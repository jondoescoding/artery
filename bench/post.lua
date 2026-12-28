wrk.method = "POST"
wrk.body = '{"customer":"Ada","lines":[{"item":3,"count":2},{"item":57,"count":1},{"item":100,"count":99}]}'
wrk.headers["Content-Type"] = "application/json"
