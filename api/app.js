import { randomUUID } from 'node:crypto';
import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { load, save } from './db.js';

const SECRET = process.env.JWT_SECRET || 'dev-secret';
const publicMember = ({ passwordHash, ...m }) => m;
const fail = (res, code, error) => res.status(code).json({ error });

export function createApp(file) {
  const db = load(file);
  const app = express();
  app.use(express.json());

  const auth = (req, res, next) => {
    try {
      req.userId = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET).sub;
      next();
    } catch {
      fail(res, 401, 'Missing or invalid token');
    }
  };

  // --- auth (public) ---
  app.post('/auth/register', (req, res) => {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) return fail(res, 400, 'name, email and password are required');
    if (db.members.some((m) => m.email === email)) return fail(res, 409, 'Email already registered');
    const member = { id: randomUUID().slice(0, 8), name, email, passwordHash: bcrypt.hashSync(password, 8) };
    db.members.push(member);
    save(file, db);
    res.status(201).json(publicMember(member));
  });

  app.post('/auth/login', (req, res) => {
    const { email, password } = req.body || {};
    const member = db.members.find((m) => m.email === email);
    if (!member || !bcrypt.compareSync(password || '', member.passwordHash)) return fail(res, 401, 'Wrong email or password');
    const token = jwt.sign({ sub: member.id }, SECRET, { expiresIn: '8h' });
    res.json({ token, member: publicMember(member) });
  });

  // --- members ---
  app.get('/members', auth, (req, res) => res.json(db.members.map(publicMember)));

  app.get('/members/:id', auth, (req, res) => {
    const member = db.members.find((m) => m.id === req.params.id);
    member ? res.json(publicMember(member)) : fail(res, 404, 'Member not found');
  });

  app.get('/members/:id/bookings', auth, (req, res) => {
    if (req.params.id !== req.userId) return fail(res, 403, 'You can only see your own bookings');
    res.json(db.bookings.filter((b) => b.memberId === req.userId));
  });

  // --- classes ---
  app.get('/classes', auth, (req, res) => res.json(db.classes));

  app.post('/classes/:id/book', auth, (req, res) => {
    const cls = db.classes.find((c) => c.id === req.params.id);
    if (!cls) return fail(res, 404, 'Class not found');
    const taken = db.bookings.filter((b) => b.classId === cls.id);
    if (taken.some((b) => b.memberId === req.userId)) return fail(res, 409, 'Already booked');
    if (taken.length >= cls.capacity) return fail(res, 409, 'Class is full');
    const booking = { id: randomUUID().slice(0, 8), memberId: req.userId, classId: cls.id };
    db.bookings.push(booking);
    save(file, db);
    res.status(201).json(booking);
  });

  // --- bookings ---
  app.delete('/bookings/:id', auth, (req, res) => {
    const booking = db.bookings.find((b) => b.id === req.params.id);
    if (!booking) return fail(res, 404, 'Booking not found');
    if (booking.memberId !== req.userId) return fail(res, 403, 'Not your booking');
    db.bookings = db.bookings.filter((b) => b !== booking);
    save(file, db);
    res.json({ id: booking.id, cancelled: true });
  });

  app.use((err, req, res, next) => fail(res, err.status || 500, err.message));
  return app;
}
