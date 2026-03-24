from __future__ import annotations

import http.server
import pathlib
import socketserver
import threading
from dataclasses import dataclass


@dataclass(slots=True)
class ServerHandle:
    thread: threading.Thread
    server: socketserver.TCPServer
    url: str


def start_server(root: pathlib.Path, host: str, port: int) -> ServerHandle:
    class Handler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(root), **kwargs)

    server = socketserver.TCPServer((host, port), Handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    url = f"http://{host}:{port}"
    return ServerHandle(thread=thread, server=server, url=url)
