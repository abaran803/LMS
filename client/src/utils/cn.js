// shadcn's cn(): joins class names (strings, arrays, { class: condition } objects) and lets a
// later Tailwind class win over an earlier one that sets the same thing: cn('px-2', 'px-4') →
// 'px-4'. Components added by the shadcn CLI import the `cn` package directly; our own code
// imports it from here.
export { cn } from 'cn';
