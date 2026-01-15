from aralects.repositories.base import BaseRepository
from aralects.models.lexicon.model import LexiconProject
from aralects.models.lexicon.schema import LexiconProjectCreate, LexiconProjectUpdate


class LexiconProjectRepository(
    BaseRepository[LexiconProject, LexiconProjectCreate, LexiconProjectUpdate]
):
    model = LexiconProject
