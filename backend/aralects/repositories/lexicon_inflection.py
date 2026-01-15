from aralects.repositories.base import BaseRepository
from aralects.models.lexicon.model import Inflection
from aralects.models.lexicon.schema import InflectionCreate, InflectionUpdate


class InflectionRepository(
    BaseRepository[Inflection, InflectionCreate, InflectionUpdate]
):
    model = Inflection
