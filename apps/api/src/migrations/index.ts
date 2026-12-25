import "../bootstraps/env.bootstrap.js";
import { connectDB, disconnectDatabase } from "../bootstraps/db.bootstrap.js";
import userSchemaMigration from "./001_update_user_schema.migration.js";

await connectDB();

await userSchemaMigration();

await disconnectDatabase();