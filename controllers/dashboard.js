const { GetDB, SyncDB } = require("../helpers/db");
const { GetCurrentSemester, GetSemesterCourses } = require("../helpers/semester");

let sortAsc = true;
let counter = 2;

const GetDashboard = (req, res) => {
    const db = GetDB();

    if (req.session) {
        if (!req.session.is_staff && !req.session.is_admin) { // we are student
            const student = db.students.find(s => s.id === req.session.user_id);
            const students_courses = db.students_courses.filter(sc => sc.student_id === student.id);
            let courses = students_courses.map(sc => ({ ...sc, title: db.courses.find(c => c.id === sc.course_id).title }));
            courses = courses.map(sc => ({ ...sc, teacher_name: db.staff.find(t => t.id === sc.teacher_id).name }));
            courses = courses.map(sc => ({ ...sc, semester_code: db.semesters.find(s => s.id === sc.semester_id).code }));

            if (req.query["sort_by"] === "grade") {
                courses = [...courses].sort((a, b) => sortAsc ? a.grade - b.grade : b.grade - a.grade);
            } else if (req.query["sort_by"] === "semester") {
                courses = [...courses].sort((a, b) => sortAsc ? a.semester_code.localeCompare(b.semester_code) : b.semester_code.localeCompare(a.semester_code));
            } else if (req.query["sort_by"] === "course") {
                courses = [...courses].sort((a, b) => sortAsc ? a.title.localeCompare(b.title) : b.title.localeCompare(a.title));
            }

            if (req.query["sort_by"]) sortAsc = !sortAsc;

            return res.render("dashboard", { courses, student });
        } else if (req.session.is_staff) { //we are teachers
            let teacher_courses = db.students_courses.filter(sc => sc.teacher_id === req.session.user_id);
            teacher_courses = teacher_courses.map(sc => ({ ...sc, course_title: db.courses.find(c => c.id === sc.course_id).title, student_name: db.students.find(s => s.id === sc.student_id).name, semester_code: db.semesters.find(s => s.id === sc.semester_id).code, semester_startdate: db.semesters.find(s => s.id === sc.semester_id).start_date }));
            teacher_courses.sort((a, b) => new Date(b.semester_startdate).getTime() - new Date(a.semester_startdate).getTime())

            let max = new Date(db.semesters[0].start_date).getTime();
            let current_semester = db.semesters[0].code;
            db.semesters.forEach(s => {
                if (new Date(s.start_date).getTime() > max) {
                    max = new Date(s.start_date).getTime();
                    current_semester = s.code;
                }
            });
            res.render("dashboard", { courses: teacher_courses, current_semester });
        } else {
            const current_semester_code = GetCurrentSemester();
            const semester_courses = GetSemesterCourses();
            res.render("dashboard", { attendent_ids: [], message: null, attendents: [], semester_courses, semesters: db.semesters, current_semester: current_semester_code, students: db.students, courses: db.courses, teachers: db.staff });
        }
    }
    else { res.redirect("/") };
};

const PostModifyGrade = (req, res) => {
    if (!req.session && !req.session.is_staff) return res.redirect("/");

    const db = GetDB();
    const { grade, semester_id, student_id, teacher_id, course_id, comments } = req.body;

    let max = new Date(db.semesters[0].start_date).getTime();
    let current_semester = db.semesters[0].code;
    db.semesters.forEach(s => {
        if (new Date(s.start_date).getTime() > max) {
            max = new Date(s.start_date).getTime();
            current_semester = s.code;
        }
    });

    const semester = db.semesters.find(s => s.id == semester_id);
    if (semester.code != current_semester) return res.redirect("/dashboard");

    const sc = db.students_courses.find(sc => sc.semester_id == semester_id && sc.student_id == student_id && sc.course_id == course_id && sc.teacher_id == teacher_id);

    if (!sc) return res.redirect("/dashboard");

    sc.grade = grade;
    sc.comments = comments;

    SyncDB(db);
    res.redirect('/dashboard');
}

const PostModifyClass = (req, res) => {
    if (!(req.session && req.session.is_admin)) return res.redirect("/");

    const { selection, action } = req.body;
    const [course_id, teacher_id, semester_id] = selection.split("_");

    const db = GetDB();

    if (action == "attendents") {
        const attendents = db.students_courses.filter(
            sc => sc.course_id == course_id &&
                sc.teacher_id == teacher_id &&
                sc.semester_id == semester_id
        ).map(sc => ({
            name: db.students.find(s => s.id == sc.student_id).name,
            id: db.students.find(s => s.id == sc.student_id).id
        }));
        
        const attendent_ids = attendents.map(a => a.id);
        const current_semester_code = GetCurrentSemester();
        const semester_courses = GetSemesterCourses();
        res.render("dashboard", { selection, attendent_ids, message: null , students: db.students, semester_courses, semesters: db.semesters, current_semester: current_semester_code, students: db.students, courses: db.courses, teachers: db.staff });
    } else {
        const updated_students_courses = db.students_courses.filter(
            sc => !(sc.course_id == course_id &&
                sc.teacher_id == teacher_id &&
                sc.semester_id == semester_id)
        );
        db.students_courses = updated_students_courses;
        SyncDB(db);
        res.redirect("/dashboard");
    }
}

const PostAddSemester = (req, res) => {
    if (!(req.session && req.session.is_admin)) return res.redirect("/");

    const { code, start_date } = req.body;
    if (!code || code.length < 1 || !start_date || start_date.length != 10) return res.redirect("/dashboard");

    const db = GetDB();
    db.semesters.push({ id: ++counter, code, start_date });
    SyncDB(db);
    res.redirect("/dashboard");
}

const PostAddClass = (req, res) => {
    if (!(req.session && req.session.is_admin)) return res.redirect("/");

    const student_ids = Object.keys(req.body)
    .filter(key => !isNaN(key))
    .map(Number);

    if (student_ids.length < 1) {
        const current_semester_code = GetCurrentSemester();
        const semester_courses = GetSemesterCourses();
        return res.render("dashboard", { attendent_ids: [], message: `No attendents selected.`, attendents: [], semester_courses, semesters: db.semesters, current_semester: current_semester_code, students: db.students, courses: db.courses, teachers: db.staff });
    }

    let {course_title, teacher_id, semester_code} = req.body;
    teacher_id = Number(teacher_id);

    const db = GetDB();
    const teacher = db.staff.find(t => t.id == teacher_id);
    if (teacher.subject != course_title) {
        const current_semester_code = GetCurrentSemester();
        const semester_courses = GetSemesterCourses();
        return res.render("dashboard", { attendent_ids: [], message: `Incompatiblity, ${course_title} with ${teacher.name}`, attendents: [], semester_courses, semesters: db.semesters, current_semester: current_semester_code, students: db.students, courses: db.courses, teachers: db.staff });
    }

    const semester_id = +db.semesters.find(s => s.code == semester_code).id;
    const course_id = +db.courses.find(c => c.title == course_title).id;

    for (let sid of student_ids) {
        db.students_courses.push({
            semester_id, course_id, student_id: +sid, teacher_id, grade: 0, comments: ''
        });
    }

    SyncDB(db);
    res.redirect("/dashboard");
}

const PostModifyAttendents = (req, res) => {
    if(!(req.session && req.session.is_admin)) return res.redirect("/");
    const {selection} = req.body;
    let [course_id, teacher_id, semester_id] = selection.split("_").map(part => +part);

    let students = Object.fromEntries(
        Object.entries(req.body)
        .filter(([key]) => !isNaN(key))
    );
    students = Object.entries(students).map(([key, value]) => ({
        id: key,
        status: value
    }));
    
    const db = GetDB();
    students.map(s => {
        if(s.status == "on") {
            const sc = {course_id, teacher_id, semester_id, student_id: +s.id, grade: 0, comments: ''};
            if (!db.students_courses.find(sc => sc.course_id == course_id && sc.teacher_id == teacher_id && sc.semester_id == semester_id && sc.student_id == s.id)) {
                db.students_courses.push(sc);
            }
        } else {
            const index = db.students_courses.findIndex(sc => sc.course_id == course_id && sc.teacher_id == teacher_id && sc.semester_id == semester_id && sc.student_id == s.id);
            if (index) {
                db.students_courses = db.students_courses.filter((_, i) => i != index);
            }
        }
    });
    SyncDB(db);
    res.redirect("/dashboard");
}

module.exports = {
    DashboardController: { 
        GetDashboard, 
        PostModifyGrade, 
        PostModifyClass, 
        PostAddSemester,
        PostAddClass,
        PostModifyAttendents
    }
};