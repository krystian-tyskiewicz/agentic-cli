#!/usr/bin/env node
import { Command } from 'commander';
import { call, memberIdFromToken } from '../src/client.js';

// Prints JSON to stdout on success, or { error, status } JSON to stderr (exit 1) on failure.
async function run(method, path, body) {
  const { ok, status, data } = await call(method, path, body);
  if (ok) return console.log(JSON.stringify(data, null, 2));
  console.error(JSON.stringify({ error: data.error, status }, null, 2));
  process.exitCode = 1;
}
const id = encodeURIComponent;

const program = new Command('gym').description('Gym classes CLI — JSON output, built for AI agents');

program
  .command('register')
  .description('Create an account')
  .requiredOption('--name <name>')
  .requiredOption('--email <email>')
  .requiredOption('--password <password>')
  .action((o) => run('POST', '/auth/register', o));

program
  .command('login')
  .description('Log in; returns a token to put in GYM_TOKEN')
  .requiredOption('--email <email>')
  .requiredOption('--password <password>')
  .action((o) => run('POST', '/auth/login', o));

const members = program.command('members').description('Gym members');
members.command('list').description('List all members').action(() => run('GET', '/members'));
members.command('get <memberId>').description('Get one member').action((m) => run('GET', `/members/${id(m)}`));

const classes = program.command('classes').description('Gym classes');
classes.command('list').description('List all classes').action(() => run('GET', '/classes'));
classes.command('book <classId>').description('Book a class for the logged-in member').action((c) => run('POST', `/classes/${id(c)}/book`));

const bookings = program.command('bookings').description('Class bookings');
bookings
  .command('list')
  .description('List bookings (default: the logged-in member)')
  .option('--member <memberId>', 'member id; defaults to the token owner')
  .action((o) => run('GET', `/members/${id(o.member || memberIdFromToken())}/bookings`));
bookings.command('cancel <bookingId>').description('Cancel a booking').action((b) => run('DELETE', `/bookings/${id(b)}`));

program
  .command('schema')
  .description('List every command with its arguments and options (JSON)')
  .action(() => {
    const walk = (cmd, prefix = '') =>
      cmd.commands.flatMap((c) => {
        const name = `${prefix}${c.name()}`;
        return c.commands.length
          ? walk(c, `${name} `)
          : [{ command: name, description: c.description(), arguments: c.registeredArguments.map((a) => a.name()), options: c.options.map((o) => o.flags) }];
      });
    console.log(JSON.stringify(walk(program), null, 2));
  });

program.parseAsync();
