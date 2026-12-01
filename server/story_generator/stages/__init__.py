"""The stages of writing a story, one per module, in the order the workflow runs
them.

The stages run one after another, each on what the ones before it wrote:

    concepts → plot ends → mesh → scenes → choices → validity

The story is built from its concepts: the author adds them; the author casts
the main characters and writes their backstories; every concept gets a plot that
follows its characters, begun as its start and its goal; the mesh fills every plot in between, so
that the plots meet; every scene is built from versions dedicated to the
concepts of its events' plots, merged between the concepts' markers; and the
choices that end the scenes come after them. Last, the story is played as the
benchmark plays it, to check that it does what the benchmark needs of it."""

import collections.abc

import cortexgrid
import cortexgrid_infer
from server.story_generator import stage
from server.story_generator.stages.choices import Choices
from server.story_generator.stages.concepts import Concepts
from server.story_generator.stages.mesh import Mesh
from server.story_generator.stages.plots import Plots
from server.story_generator.stages.scenes import Scenes
from server.story_generator.stages.validity import Validity

STAGES_BY_NAME: dict[str, collections.abc.Callable[[cortexgrid.Deployment[cortexgrid_infer.CompletingModel]], stage.Stage]] = {
    "concepts": Concepts,
    "plots": Plots,
    "mesh": Mesh,
    "scenes": Scenes,
    "choices": Choices,
    "validity": lambda _: Validity(),
}
