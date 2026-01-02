const { GetDB } = require("../helpers/db");

const GetStaffListing = (req, res) => {
    const db = GetDB();
    res.render("staff", { staff: db.staff });
};

const GetStaffDetails = (req, res) => {
    const db = GetDB();

    let teacher;
    teacher = db.staff.find(t => t.id == req.params.id);
    res.render("tinfo.ejs", { teacher });
};

module.exports = {
    StaffController: { GetStaffDetails, GetStaffListing }
}