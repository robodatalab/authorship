import concurrent.futures

import cortexgrid
import cortexgrid_infer
import fastapi

from server import log
from server.models import cluster, long_context_qwen

_log = log.logger(__name__)

GEC_MODEL = "Unbabel/gec-t5_small"
STYLE_MODEL = "gemini-3.1-pro-preview"
# The model that generates a story with its author.
WRITING_MODEL = "claude-opus-5-5"

def deploy_inference_models(app: fastapi.FastAPI) -> None:
    _log.info("Starting the completion models")
    cortexgrid.Experiment.init(cluster.EXPERIMENT_NAME)
    gec_model = cortexgrid_infer.HuggingFaceImporter(GEC_MODEL, cortexgrid_infer.TextRewriter)
    with concurrent.futures.ThreadPoolExecutor() as importing:
        imported = {
            importer.model_id: importing.submit(cluster.ensure_weights_imported, importer)
            for importer in (long_context_qwen.LONG_CONTEXT_QWEN, gec_model)
        }
        imported[long_context_qwen.LONG_CONTEXT_QWEN.model_id].result()
        causal_deployment = cluster.deploy(
            long_context_qwen.LONG_CONTEXT_QWEN, **long_context_qwen.LONG_CONTEXT_QWEN_DEPLOYMENT.config
        )
        app.state.inference_models[long_context_qwen.LONG_CONTEXT_QWEN.model_id] = causal_deployment.key
        cortexgrid.wait_for_model_serving(causal_deployment.key)
        app.state.causal_deployment = causal_deployment
        imported[GEC_MODEL].result()
        gec_deployment = cluster.deploy(gec_model)
        app.state.inference_models[GEC_MODEL] = gec_deployment.key
        cortexgrid.wait_for_model_serving(gec_deployment.key)
        app.state.gec_deployment = gec_deployment
        style_model = cortexgrid_infer.Hosted(STYLE_MODEL, cortexgrid_infer.GeminiText2Text)
        cortexgrid.register_model(
            style_model.serve_app,
            family=style_model.family,
            suffix=style_model.suffix,
            requirements=style_model.requirements(),
            config=style_model.config(),
        )
        style_deployment = cortexgrid.deploy_model(
            family=style_model.family,
            suffix=style_model.suffix,
            run_name=cortexgrid.IMPORTED,
            timeout=cluster.DEPLOY_TIMEOUT_S,
        )
        app.state.inference_models[STYLE_MODEL] = style_deployment.key
        cortexgrid.wait_for_model_serving(style_deployment.key)
        app.state.style_deployment = style_deployment
        writing_model = cortexgrid_infer.Hosted(WRITING_MODEL, cortexgrid_infer.AnthropicText2Text)
        cortexgrid.register_model(
            writing_model.serve_app,
            family=writing_model.family,
            suffix=writing_model.suffix,
            requirements=writing_model.requirements(),
            config=writing_model.config(),
        )
        writing_deployment = cortexgrid.deploy_model(
            family=writing_model.family,
            suffix=writing_model.suffix,
            run_name=cortexgrid.IMPORTED,
            timeout=cluster.DEPLOY_TIMEOUT_S,
        )
        app.state.inference_models[WRITING_MODEL] = writing_deployment.key
        cortexgrid.wait_for_model_serving(writing_deployment.key)
        app.state.writing_deployment = writing_deployment
    _log.info("Completion models created")
