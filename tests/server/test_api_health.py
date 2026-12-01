import unittest

import fastapi.testclient

from server import api


class Health(unittest.TestCase):
    def test_answers_while_the_server_is_up(self) -> None:
        response = fastapi.testclient.TestClient(api.app).get("/health")
        self.assertEqual(response.status_code, 200)


if __name__ == "__main__":
    unittest.main()
