const fs = require("fs");

function GetCurrentSemester() {
    const db = JSON.parse(fs.readFileSync("db.json"));
    let max = new Date(db.semesters[0].start_date).getTime();
    let current_semester = db.semesters[0].code;
    db.semesters.forEach(s => {
        if (new Date(s.start_date).getTime() > max) {
            max = new Date(s.start_date).getTime();
            current_semester = s.code;
        }
    });
    return current_semester;
}

function GetSemesterCourses() {
    const current_semester_code = GetCurrentSemester();
    const db = JSON.parse(fs.readFileSync("db.json"));
    let semester_courses = db.students_courses.map(sc => (
        {
            teacher_id: sc.teacher_id, 
            course_id: sc.course_id,
            semester_id: sc.semester_id,
            student_id: sc.student_id,
            semester_code: db.semesters.find(s => s.id == sc.semester_id).code,
            teacher_name: db.staff.find(t => t.id == sc.teacher_id).name,
            course_name: db.courses.find(c => c.id == sc.course_id).title
        }
    ));
    
    semester_courses = semester_courses.filter(c => c.semester_code == current_semester_code);
    semester_courses = semester_courses.filter((obj, index, self) =>
        index === self.findIndex(o => JSON.stringify({course_id: o.course_id, teacher_id: o.teacher_id}) === JSON.stringify({course_id: obj.course_id, teacher_id: obj.teacher_id}))
    );

    return semester_courses;
}

module.exports = {GetCurrentSemester, GetSemesterCourses};