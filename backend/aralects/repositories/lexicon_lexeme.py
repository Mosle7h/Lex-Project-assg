from aralects.repositories.base import BaseRepository
from aralects.models.lexicon.model import Lexeme
from aralects.models.lexicon.schema import LexemeCreate, LexemeUpdate


class LexemeRepository(BaseRepository[Lexeme, LexemeCreate, LexemeUpdate]):
    model = Lexeme
