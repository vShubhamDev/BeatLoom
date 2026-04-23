import mongoose from 'mongoose';
const User = mongoose.model('UserTest', new mongoose.Schema({ fullName: String }));
const u = new User({ fullName: 'Test' });
console.log(JSON.stringify(u));
console.log(u._id)
