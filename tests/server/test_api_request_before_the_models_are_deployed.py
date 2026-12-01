import unittest

import fastapi.testclient

from server import api


class RequestBeforeTheModelsAreDeployed(unittest.TestCase):
    def test_is_told_the_models_are_still_being_deployed(self) -> None:
        api.app.state.causal_deployment = None

        response = fastapi.testclient.TestClient(api.app).post(
            "/generate/blurb", json={"path": "manuscript.author", "text": ""}
        )

        self.assertEqual(response.status_code, 503)
        self.assertEqual(
            response.json(), {"detail": "The models are still being deployed"}
        )


if __name__ == "__main__":
    unittest.main()
