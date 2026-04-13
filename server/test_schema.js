import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  fullName: { type: String },
  email: { type: String }
});

const User = mongoose.model('UserTest', userSchema);

const u = new User({ fullName: "Test", email: "test@test.com" });
console.log(JSON.stringify(u));