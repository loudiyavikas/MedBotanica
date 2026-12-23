import json
import re
from functools import lru_cache
from pathlib import Path
from typing import Literal

from google import genai
from google.genai import errors, types
from pydantic import BaseModel

from app.core.config import settings


class PlantIdentification(BaseModel):
    is_plant: bool
    common_name: str | None = None
    species: str | None = None
    family: str | None = None
    region: str | None = None
    medicinal_uses: list[str] = []
    herbal_uses: list[str] = []
    ayurvedic_uses: list[str] = []
    confidence: Literal["high", "medium", "low"] = "low"


PROMPT = """You are a botanist specialising in Indian medicinal and herbal plants.
Identify the plant in this photo, usually from its leaf.

- If the photo does not show a plant, set is_plant to false and leave the other fields empty.
- species: the scientific binomial name only, e.g. "Azadirachta indica".
- region: where the plant is native and where it is commonly grown, mentioning India where relevant.
- medicinal_uses, herbal_uses, ayurvedic_uses: short phrases, at most 5 each. Leave a list empty if nothing is well documented.
- confidence: how sure you are of the identification. Use "low" if the leaf is unclear or could be several plants."""

_client = genai.Client(
    api_key=settings.gemini_api_key,
    http_options=types.HttpOptions(timeout=30_000, retry_options=types.HttpRetryOptions(attempts=2)),
)

# Overloaded (5xx), rate-limited (429) or retired (404) models are skipped in favour of the next one.
_FALLBACK_CODES = {404, 429}

_SKIP_WORDS = {"spp", "var", "subsp", "also", "sp"}


def _species_keys(species: str) -> set[str]:
    keys = set()
    for part in re.split(r"/|\(|,", species.lower()):
        words = [w for w in re.findall(r"[a-z]+", part) if w not in _SKIP_WORDS]
        if words:
            keys.add(" ".join(words[:2]))
    return keys


def _name_keys(names: str | list[str]) -> set[str]:
    if isinstance(names, str):
        names = re.split(r"/|,", names)
    return {n.strip().lower() for n in names if n.strip()}


@lru_cache
def _load_dataset() -> list[dict]:
    entries = []
    for path in Path(settings.plants_data_dir).rglob("*.json"):
        data = json.loads(path.read_text(encoding="utf-8"))
        for item in data if isinstance(data, list) else []:
            meta = item.get("metadata") or {}
            if not meta.get("species"):
                continue
            entries.append({
                "species_keys": _species_keys(meta["species"]),
                "name_keys": _name_keys(meta.get("common_names") or meta.get("common_name") or ""),
                "captions": [c.strip() for c in item.get("captions", []) if c.strip()],
                "source_urls": meta.get("source_urls") or meta.get("source_url") or [],
            })
    return entries


def _match_dataset(plant: PlantIdentification) -> dict | None:
    binomial = next(iter(_species_keys(plant.species or "")), "")
    genus = binomial.split(" ")[0] if binomial else ""
    name = (plant.common_name or "").strip().lower()

    matches = [
        e for e in _load_dataset()
        if binomial in e["species_keys"]
        or (genus and genus in e["species_keys"])
        or (name and name in e["name_keys"])
    ]
    if not matches:
        return None

    captions = list(dict.fromkeys(c for e in matches for c in e["captions"]))
    sources = list(dict.fromkeys(u for e in matches for u in e["source_urls"]))
    return {"captions": captions, "source_urls": sources}


async def _identify(model: str, image: bytes, mime_type: str) -> PlantIdentification:
    response = await _client.aio.models.generate_content(
        model=model,
        contents=[types.Part.from_bytes(data=image, mime_type=mime_type), PROMPT],
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=PlantIdentification,
            temperature=0.2,
        ),
    )
    return response.parsed or PlantIdentification.model_validate_json(response.text)


async def predict_image(image: bytes, mime_type: str) -> dict:
    models = [settings.gemini_model, *(m.strip() for m in settings.gemini_fallback_models.split(",") if m.strip())]
    for i, model in enumerate(models):
        try:
            plant = await _identify(model, image, mime_type)
            break
        except errors.APIError as e:
            retryable = isinstance(e, errors.ServerError) or e.code in _FALLBACK_CODES
            if not retryable or i == len(models) - 1:
                raise

    return {
        "identified": plant.is_plant and bool(plant.species),
        "plant": plant.model_dump(),
        "dataset_match": _match_dataset(plant) if plant.is_plant else None,
        "model": model,
    }
