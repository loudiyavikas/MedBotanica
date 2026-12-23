from beanie import init_beanie
from pymongo import AsyncMongoClient

from app.core.config import settings
from app.models.detection import Detection
from app.models.user import User

client: AsyncMongoClient | None = None


async def init_db():
    global client
    client = AsyncMongoClient(settings.mongodb_uri)
    await init_beanie(database=client[settings.mongo_dbname], document_models=[User, Detection])
