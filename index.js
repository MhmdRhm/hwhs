const path = require("path");
const express = require("express");

const { ParseCookies, SessionMiddleware } = require("./helpers/middlewares");
const { LoginController, LogoutController } = require("./controllers/auth");
const { StaffController } = require("./controllers/staff");
const { DashboardController } = require("./controllers/dashboard");

const app = express();

app.set("view engine", "ejs");
app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ "extended": true }));

app.use(ParseCookies);
app.use((req, res, next) => SessionMiddleware(req, res, next, app));

app.get("/", (_, res) => res.render("index"));

app.get("/login", LoginController.GetLogin);
app.post("/login", LoginController.PostLogin);
app.get("/logout", LogoutController);

app.get("/staff", StaffController.GetStaffListing);
app.get("/staff/:id", StaffController.GetStaffDetails);

app.get("/dashboard", DashboardController.GetDashboard);
app.post("/dashboard/modify-grade", DashboardController.PostModifyGrade);
app.post("/dashboard/modify-class", DashboardController.PostModifyClass);
app.post("/dashboard/add-semester", DashboardController.PostAddSemester);
app.post("/dashboard/add-class", DashboardController.PostAddClass);
app.post("/dashboard/modify-attendents", DashboardController.PostModifyAttendents);

app.listen(80);