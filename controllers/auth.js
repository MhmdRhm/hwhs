const { GetDB, SyncDB } = require("../helpers/db");

const GetLogin = (req, res) => {
    if (!req.session) res.render("login.ejs", { message: null });
    else res.redirect("/dashboard");
};

const PostLogin = (req, res) => {
    const generateSessionId = () => Date.now().toString();

    const { name, password } = req.body;
    if(!name || name.length < 1 || !password || password.length < 1) return res.redirect("/login");

    let student, admin = null;
    const sessionId = generateSessionId();
    const db = GetDB();

    student = db.students.find(s => s.name.toLowerCase() === name.toLowerCase().trim() && s.password === password); // Im intentionaly adding vulnerablities, no worries!
    admin = db.admins.find(a => a.name.split(".")[1].trim().toLowerCase() === name.toLowerCase().trim() && a.password === password);
    teacher = db.staff.find(t => t.name.split(".")[1].trim().toLowerCase() === name.toLowerCase().trim() && t.password === password);
    
    if (!student && !admin && !teacher) {
        return res.status(401).render("login.ejs", { message: "Invalid credentials!" });
    }

    let session = {};
    if (admin) session = { id: sessionId, name: admin.name, createdAt: Date.now(), is_staff: false, is_admin: true, user_id: admin.id };
    else if (student) session = { id: sessionId, name: student.name, createdAt: Date.now(), is_staff: false, is_admin: false, user_id: student.id };
    else if (teacher) session = { id: sessionId, name: teacher.name, createdAt: Date.now(), is_staff: true, is_admin: false, user_id: teacher.id };

    db.sessions.push(session);
    SyncDB(db);

    res.cookie("sessionId", sessionId, { httpOnly: true });
    res.redirect("/dashboard");
}

const LogoutController = (req, res) => {
    if (!req.session) return res.redirect("/");

    const db = GetDB();
    db.sessions = db.sessions.filter(s => s.id != req.session.id);
    SyncDB(db);
    res.redirect("/login");
}


module.exports = {
    LoginController: { GetLogin, PostLogin },
    LogoutController
};