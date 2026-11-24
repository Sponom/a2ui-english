import os

from a2ui.core.basic_catalog import BasicCatalog
from a2ui.core.schema import ProtocolVersion
from a2ui.processor import CatalogConfig
from a2ui.utils import load_examples

EXAMPLES = os.path.join(os.path.dirname(__file__), "..", "examples", "0.9")


def test_all_screen_examples_validate_against_basic_catalog():
    catalog = CatalogConfig(BasicCatalog(ProtocolVersion.V0_9)).transformed_catalog
    text = load_examples([catalog], EXAMPLES, validate=True)
    for name in ["START_SCREEN", "ROLEPLAY_TURN", "STORY_QUESTIONS", "FEEDBACK"]:
        assert name in text.upper()
