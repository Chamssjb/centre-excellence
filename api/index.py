import os, sys
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from server import H


class handler(H, BaseHTTPRequestHandler):
    pass
