import { EMAIL } from './content';

export const WELCOME = [
  { type: 'output', text: 'Welcome to Rizky-OS v2.4.0 (stable)' },
  { type: 'output', text: 'Type "help" to see available commands.' },
];

const COMMANDS = {
  help: () => 'Available commands: help, about, skills, contact, clear, date',
  about: () =>
    'Rizky Ferdiansyah — System & Network Administrator turning Full-Stack Web Developer. Specializing in high-availability infrastructure and interactive web apps.',
  skills: () =>
    'Linux [██████████] 95%\nNetworking [█████████░] 90%\nVirtualization [████████░░] 85%\nDatabases [███████░░░] 70%',
  contact: () => `Email: ${EMAIL}\nLinkedIn: in/rizky-ferdiansyah\nGitHub: github.com/ferdiansyahh04\nLocation: Jakarta, Indonesia`,
  date: () => new Date().toString(),
};

/** Runs one command and returns the new list of terminal lines. */
export function run(input, lines) {
  const command = input.trim().toLowerCase();
  if (command === 'clear') return [];
  const text = Object.hasOwn(COMMANDS, command)
    ? COMMANDS[command]()
    : `Command not found: ${command}. Type "help" for a list of commands.`;
  return [...lines, { type: 'input', text: `root@rizky:~# ${input}` }, { type: 'output', text }];
}
