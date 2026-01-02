const fs = require("fs");

const GetDB = () => {
    return JSON.parse(fs.readFileSync("db.json"));
};

const SyncDB = (db) => {
    fs.writeFileSync("db.json", JSON.stringify(db, null, 2), "utf-8");
}

module.exports = {GetDB, SyncDB};
