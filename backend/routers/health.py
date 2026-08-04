from fastapi import APIRouter

router = APIRouter(tags=["health"])


@router.get("/")
def home():
    """Health check endpoint"""
    return {"message": "Backend is running!", "status": "healthy"}
