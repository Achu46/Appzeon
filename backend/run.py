import sys
import uvicorn
from app.config import get_settings


def main() -> None:
    """Start the FastAPI server using PORT from environment/settings."""
    settings = get_settings()
    reload_mode = "--prod" not in sys.argv
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=settings.PORT,
        reload=reload_mode,
    )


if __name__ == "__main__":
    main()
