import "../bootstraps/env.bootstrap.js";
import { connectDB, disconnectDatabase } from "../bootstraps/db.bootstrap.js";
import { createAdmin } from "./admin.seeder.js";

await connectDB();

await disconnectDatabase();
