from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt

from app.core.config import settings
from app.models.detection import Detection
from app.services.ml import predict_image
from app.services.storage import save_file

router = APIRouter(prefix="/predict", tags=["predict"])
auth_scheme = HTTPBearer()

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_BYTES = 10 * 1024 * 1024


def get_user_id_from_token(token: HTTPAuthorizationCredentials) -> str:
    try:
        payload = jwt.decode(token.credentials, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token")
    return user_id


@router.post("/")
async def predict(file: UploadFile = File(...), token: HTTPAuthorizationCredentials = Depends(auth_scheme)):
    user_id = get_user_id_from_token(token)

    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=415, detail="Upload a JPEG, PNG or WebP photo")
    image = await file.read()
    if len(image) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="Photo is larger than 10 MB")
    await file.seek(0)

    saved_url = await save_file(file)
    try:
        result = await predict_image(image, file.content_type)
    except Exception:
        raise HTTPException(status_code=502, detail="Plant identification failed. Please try again.")

    det = Detection(user_id=user_id, image_url=saved_url, result=result)
    await det.insert()
    return {"result": result, "image_url": saved_url}
