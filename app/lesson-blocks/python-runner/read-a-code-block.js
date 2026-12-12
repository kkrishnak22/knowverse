// Reading a block of Python from a lesson, with its settings on "#!" lines at the top:
//
//   ```kv-lab
//   #! title: Your first variable
//   #! inputs: Ravi | 20
//   age = 20   # Python makes the value 20 and sticks the name age on it
//   ```
//
//   readTheCodeBlock(blockText) → { settings: { title, inputs }, code }

/** The settings (the "#! name: value" lines before the code) and the code itself. */
export function readTheCodeBlock(blockText) {
  const settings = {};
  const lines = [];
  for (const line of String(blockText).split('\n')) {
    const setting = line.match(/^#!\s*([\w-]+)\s*:\s*(.*)$/);
    const beforeTheCode = !lines.length;
    if (setting && beforeTheCode) settings[setting[1]] = setting[2].trim();
    else lines.push(line);
  }
  return { settings, code: lines.join('\n').replace(/\s+$/, '') };
}

/** The answers input() gets, from "#! inputs: Ravi | 20". */
export const inputsFrom = (settings) => (settings.inputs ? settings.inputs.split('|').map((answer) => answer.trim()) : []);
