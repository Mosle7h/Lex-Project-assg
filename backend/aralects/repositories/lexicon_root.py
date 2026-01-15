from aralects.repositories.base import BaseRepository
from aralects.models.lexicon.model import Root
from aralects.models.lexicon.schema import RootCreate, RootUpdate


class RootRepository(BaseRepository[Root, RootCreate, RootUpdate]):
    model = Root
