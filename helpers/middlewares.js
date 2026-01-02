const { GetDB, SyncDB } = require("./db");

const ParseCookies = (req, _, next) => {
    const cookies = {};
    if (!req.headers.cookie) req.cookies = {};
    else {
        req.headers.cookie.split(";").forEach(cookie => {
            const [key, value] = cookie.trim().split("=");
            cookies[key] = value;
        });
    }
    req.cookies = cookies;
    next();
}

const SessionMiddleware = (req, _, next, app) => {
    const db = GetDB();
    const session = db.sessions.find(s => s.id === req.cookies.sessionId);
    if (session && (session.createdAt + (1000 * 60 * 10)) > Date.now()) {
        req.session = session;
        db.sessions.find(s => s.id === req.session.id).createdAt = Date.now();
        SyncDB(db);
    } else if (session && (session.createdAt + (1000 * 60 * 10)) <= Date.now()) {
        req.session = null;
        db.sessions = db.sessions.filter(s => s.id !== session.id);
        SyncDB(db);
    } else {
        req.session = null;
    }
    app.locals.session = req.session;
    next();
}

module.exports = {
    ParseCookies, SessionMiddleware
}
