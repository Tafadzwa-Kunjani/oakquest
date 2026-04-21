/**
 * CodingCatcher.jsx  — games/catcher/CodingCatcher.jsx
 *
 * Arcade coding game: catch falling code lines in the correct order
 * to assemble a working program. Frog mentor teaches each concept
 * before gameplay begins. Distractors must be avoided.
 *
 * Architecture:
 *  - Pure React + Canvas (no external engine dependency)
 *  - Uses CC state from stateManager for persistence between sessions
 *  - Frog mentor dialogue system mirrors Adventure mode personality
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { CC } from '../../core/stateManager.js';

// ─── Lesson data ───────────────────────────────────────────────────────────────
// Each lesson teaches one concept. "lines" = what the player must catch in order.
// "distractors" = wrong lines that must be avoided.
// "frogWrong" = rotating Ribbit comments shown when a distractor is caught.
export const CC_LESSONS = [
  {
    id:      1,
    title:   'Hello World',
    concept: 'Printing Output',
    frogIntro: [
      { text: 'Greetings, young coder! I am Ribbit, keeper of ancient programs.' },
      { text: 'Every coder begins the same way — by making the computer SAY something.' },
      { text: 'We call this "printing output". In Java, we use System.out.println().' },
      { text: 'Watch the lines fall from above. Catch them in the RIGHT ORDER to build the program!' },
      { text: 'Beware! Wrong lines will fall too. Those have a RED tint — avoid them or lose a life!' },
    ],
    frogWrong: [
      'Not quite! That line does not belong in this spell.',
      'Careful! console.log is JavaScript — we cast Java spells here!',
      'That impostor line would break the program. Avoid red-tinted blocks!',
      'print() is Python magic, not Java. Watch thy step!',
      'Wrong incantation! Look for the exact Java syntax.',
    ],
    frogWin: [
      { text: 'Magnificent! Thou hast assembled a working spell — a Hello World program!' },
      { text: 'System.out.println() is how Java speaks to the world. Remember it well!' },
      { text: 'Every great programmer started exactly here. Well done!' },
    ],
    lines: [
      'public class Main {',
      '    public static void main(String[] args) {',
      '        System.out.println("Hello, World!");',
      '    }',
      '}',
    ],
    distractors: [
      'System.in.println("Hello");',
      'public void main() {',
      'print("Hello, World!");',
      'console.log("Hello");',
      'printf("Hello");',
    ],
    output: 'Hello, World!',
    explanation: 'System.out.println() prints a line of text to the console. The text goes inside the quotes — everything inside quotes is called a String.',
    color: '#22c55e',
    speed: 90,
  },
  {
    id:      2,
    title:   'Variables',
    concept: 'Storing Values',
    frogIntro: [
      { text: 'Lesson 2! A variable is like a magical jar that holds a value.' },
      { text: 'In Java, you must say WHAT TYPE of thing the jar holds.' },
      { text: 'int for whole numbers, String for text, double for decimals.' },
      { text: 'Catch the lines to store a name and print it. Order matters!' },
      { text: 'Watch for impostors — wrong type declarations will break thy jar!' },
    ],
    frogWrong: [
      'Thou canst not use = = (double equals) to assign — that checks equality!',
      'var is JavaScript! We declare types explicitly in Java.',
      'int cannot hold text like "Hero" — use String for words!',
      'println(name) alone will not work — thou needst the full System.out.println()!',
      'Wrong declaration! String name needs the type first, then the name.',
    ],
    frogWin: [
      { text: 'Well done! Thou hast created a variable and used it!' },
      { text: 'Variables let programs remember things. They are the memory of thy code!' },
      { text: 'String name = "Hero"; — type, name, equals, value. Never forget this pattern!' },
    ],
    lines: [
      'public class Main {',
      '    public static void main(String[] args) {',
      '        String name = "Hero";',
      '        System.out.println("Hello, " + name);',
      '    }',
      '}',
    ],
    distractors: [
      'var name = "Hero";',
      'String name == "Hero";',
      'int name = "Hero";',
      'println(name);',
      'String = "Hero";',
    ],
    output: 'Hello, Hero',
    explanation: 'String name = "Hero"; creates a variable called "name" that holds the text Hero. The + operator joins two Strings together — this is called concatenation.',
    color: '#60a5fa',
    speed: 100,
  },
  {
    id:      3,
    title:   'If Statements',
    concept: 'Making Decisions',
    frogIntro: [
      { text: 'Lesson 3 — Conditionals! Programs can make DECISIONS.' },
      { text: 'An if statement says: "IF this is true, THEN do this."' },
      { text: 'if (score > 10) { ... }  — only runs if score is bigger than 10.' },
      { text: 'Notice the parentheses () around the condition and braces {} around the body!' },
      { text: 'Impostors use wrong syntax — missing brackets or using wrong keywords!' },
    ],
    frogWrong: [
      'if statements need parentheses: if (condition) — not if condition!',
      '"when" is not a keyword in Java. Use "if"!',
      'A single = means assign, not compare! Use == or > or < to compare.',
      'The else clause belongs after the if block — not by itself!',
      'Close thy braces! Every { needs a matching }.',
    ],
    frogWin: [
      { text: 'Excellent! Thou hast built a decision-making spell!' },
      { text: 'if statements give programs wisdom — they can react to different situations!' },
      { text: 'Remember: condition in () — body in {} — and always compare with == not =!' },
    ],
    lines: [
      'public class Main {',
      '    public static void main(String[] args) {',
      '        int score = 15;',
      '        if (score > 10) {',
      '            System.out.println("You win!");',
      '        }',
      '    }',
      '}',
    ],
    distractors: [
      'if score > 10 {',
      'when (score > 10) {',
      '        if (score > 10)',
      '    else {',
      'if (score = 10) {',
    ],
    output: 'You win!',
    explanation: 'if (score > 10) checks whether score is greater than 10. Since score is 15, it IS greater, so "You win!" gets printed. If score were 5, nothing would print.',
    color: '#f59e0b',
    speed: 108,
  },
  {
    id:      4,
    title:   'For Loops',
    concept: 'Repeating Actions',
    frogIntro: [
      { text: 'Lesson 4 — Loops! Instead of writing the same line 10 times...' },
      { text: '...we use a for loop to repeat automatically!' },
      { text: 'for (int i = 0; i < 3; i++) runs its body 3 times.' },
      { text: 'Three parts: START ; CONDITION ; INCREMENT — each separated by a semicolon!' },
      { text: 'The impostors mix up the order or use wrong syntax. Be vigilant!' },
    ],
    frogWrong: [
      'The for loop needs all three parts: (start; condition; increment)!',
      '"repeat" is not Java syntax — use a for loop!',
      'Python uses "for i in range()" — Java uses "for (int i = 0; i < n; i++)"!',
      'A while loop is different — for loops have a counter built in!',
      'The parts go: initializer ; condition ; update — check the order!',
    ],
    frogWin: [
      { text: 'Splendid! A loop repeats without rewriting — pure efficiency!' },
      { text: 'The for loop is one of the most powerful tools in a coder\'s arsenal!' },
      { text: 'i starts at 0, increases by 1 each time, stops when it reaches 3. Three repetitions!' },
    ],
    lines: [
      'public class Main {',
      '    public static void main(String[] args) {',
      '        for (int i = 0; i < 3; i++) {',
      '            System.out.println("Step " + i);',
      '        }',
      '    }',
      '}',
    ],
    distractors: [
      'for (i = 0; i < 3) {',
      'repeat (3 times) {',
      'for int i in range(3) {',
      '        while (i < 3) {',
      'for (i; i++; i < 3) {',
    ],
    output: 'Step 0\nStep 1\nStep 2',
    explanation: 'int i = 0 starts counting at 0. i < 3 keeps looping while i is less than 3. i++ adds 1 each time. So it prints "Step 0", "Step 1", "Step 2" — three times total.',
    color: '#a78bfa',
    speed: 118,
  },
  {
    id:      5,
    title:   'Functions',
    concept: 'Reusable Blocks',
    frogIntro: [
      { text: 'Lesson 5 — Functions! A function is a reusable spell.' },
      { text: 'You write it once, then CALL it whenever you need it.' },
      { text: 'static void greet() { ... } DEFINES the function.' },
      { text: 'greet(); in main() CALLS it and runs the body.' },
      { text: 'Functions go OUTSIDE main() but INSIDE the class. Order matters!' },
    ],
    frogWrong: [
      'Functions are defined OUTSIDE main — but still inside the class {}!',
      '"function greet()" is JavaScript. Java uses "static void greet()"!',
      '"def greet():" is Python. Remember — we cast Java spells here!',
      '"call greet();" is not Java syntax. Just write greet(); to call it!',
      'The return type goes BEFORE the name: void greet() — not the other way!',
    ],
    frogWin: [
      { text: 'Incredible! Thou hast crafted a reusable spell — a function!' },
      { text: 'Functions keep code clean and organised. A mark of a true coder!' },
      { text: '"void" means the function returns nothing — it just does something.' },
    ],
    lines: [
      'public class Main {',
      '    static void greet() {',
      '        System.out.println("Greetings!");',
      '    }',
      '    public static void main(String[] args) {',
      '        greet();',
      '    }',
      '}',
    ],
    distractors: [
      'void static greet() {',
      'function greet() {',
      'def greet():',
      '        call greet();',
      '    static greet void() {',
    ],
    output: 'Greetings!',
    explanation: 'greet() is a function defined outside main(). When main() runs "greet();", Java jumps to that function, runs it, then returns. Write it once — call it anywhere!',
    color: '#f472b6',
    speed: 125,
  },
  {
    id:      6,
    title:   'While Loops',
    concept: 'Looping with Conditions',
    frogIntro: [
      { text: 'Final lesson! The WHILE loop — it runs as long as a condition is true.' },
      { text: 'while (count < 3) { ... } — keeps looping until count reaches 3.' },
      { text: 'Unlike a for loop, you control the counter YOURSELF inside the body.' },
      { text: 'count++ means add 1 to count each time — do not forget this or it loops forever!' },
      { text: 'Impostors leave out the counter update or use wrong syntax. Catch wisely!' },
    ],
    frogWrong: [
      '"loop" is not a Java keyword. The correct spell is "while"!',
      'until() does not exist in Java — use while() with an inverted condition!',
      'do...while runs the body first then checks — while checks first!',
      'Thou must update the counter inside the loop or it runs forever!',
      'while needs parentheses: while (condition) — just like if statements!',
    ],
    frogWin: [
      { text: 'Masterful! Thou hast completed the Coding Catcher trials!' },
      { text: 'While loops are perfect when you do not know exactly how many times to repeat.' },
      { text: 'You now know: output, variables, conditions, for loops, functions, and while loops!' },
      { text: 'Thou art a true Java apprentice. The Whispering Forest salutes thee!' },
    ],
    lines: [
      'public class Main {',
      '    public static void main(String[] args) {',
      '        int count = 0;',
      '        while (count < 3) {',
      '            System.out.println("Count: " + count);',
      '            count++;',
      '        }',
      '    }',
      '}',
    ],
    distractors: [
      'loop (count < 3) {',
      'until (count >= 3) {',
      'do { count < 3 }',
      '        while count < 3 {',
      'repeat while (count < 3)',
    ],
    output: 'Count: 0\nCount: 1\nCount: 2',
    explanation: 'int count = 0 starts at 0. while (count < 3) keeps running while count is below 3. count++ adds 1 each loop. When count hits 3, the condition fails and the loop ends.',
    color: '#34d399',
    speed: 132,
  },
  // ── Lesson 7 ──
  {
    id:      7,
    title:   'Arrays',
    concept: 'Storing Lists',
    frogIntro: [
      { text: 'Lesson 7 — Arrays! An array holds MULTIPLE values in one variable.' },
      { text: 'int[] nums = {10, 20, 30}; creates an array of three integers.' },
      { text: 'nums[0] gives you the FIRST element — arrays start counting at ZERO!' },
      { text: 'nums.length tells you how many items are inside.' },
      { text: 'Impostors use wrong brackets or start counting from 1. Stay sharp!' },
    ],
    frogWrong: [
      'Arrays in Java use [] square brackets — not () or {}!',
      'Remember: the first element is at index 0, not index 1!',
      'nums(0) would call a method — use nums[0] to get an element!',
      'int nums[] also works but int[] nums is the preferred Java style!',
      'nums.size() is for Lists — arrays use nums.length (no parentheses)!',
    ],
    frogWin: [
      { text: 'Superb! Thou hast mastered the art of arrays!' },
      { text: 'Arrays are like numbered shelves — each item has an index starting from 0.' },
      { text: 'int[] nums = {10, 20, 30}; — three numbers, indices 0, 1, and 2.' },
    ],
    lines: [
      'public class Main {',
      '    public static void main(String[] args) {',
      '        int[] nums = {10, 20, 30};',
      '        System.out.println(nums[0]);',
      '        System.out.println(nums.length);',
      '    }',
      '}',
    ],
    distractors: [
      'int nums = {10, 20, 30};',
      '        System.out.println(nums(0));',
      '        System.out.println(nums[1]);',
      '        int[] nums = [10, 20, 30];',
      '        System.out.println(nums.size());',
    ],
    output: '10\n3',
    explanation: 'int[] declares an integer array. Curly braces {} hold the values. nums[0] accesses the first element (10). nums.length returns how many elements are in the array (3).',
    color: '#fb923c',
    speed: 135,
  },

  // ── Lesson 8 ──
  {
    id:      8,
    title:   'String Methods',
    concept: 'Working with Text',
    frogIntro: [
      { text: 'Lesson 8 — String Methods! Strings are objects in Java.' },
      { text: 'They come with built-in tools called METHODS you can call on them.' },
      { text: 'name.length() counts the characters. name.toUpperCase() shouts it!' },
      { text: 'name.charAt(0) grabs a single character by its index.' },
      { text: 'Impostors forget the dot or mix up method names. Be precise!' },
    ],
    frogWrong: [
      'length() on a String needs parentheses — arrays use .length without them!',
      'toUpperCase() not toUpper() — Java method names are exact, no shortcuts!',
      'charAt(0) not charAt[0] — methods use () not []!',
      'String methods are called with a DOT: name.length() not length(name)!',
      'Strings start at index 0 — charAt(1) gives the SECOND character!',
    ],
    frogWin: [
      { text: 'Wonderful! String methods are thy new allies!' },
      { text: 'Every String carries its own toolkit — length, toUpperCase, charAt and more.' },
      { text: 'Remember: String methods use () — array length does not!' },
    ],
    lines: [
      'public class Main {',
      '    public static void main(String[] args) {',
      '        String word = \"quest\";',
      '        System.out.println(word.length());',
      '        System.out.println(word.toUpperCase());',
      '    }',
      '}',
    ],
    distractors: [
      '        System.out.println(word.length);',
      '        System.out.println(word.toUpper());',
      '        System.out.println(word.size());',
      '        String word = quest;',
      '        System.out.println(length(word));',
    ],
    output: '5\nQUEST',
    explanation: 'word.length() counts characters in "quest" → 5. word.toUpperCase() returns a new String with every letter capitalised → "QUEST". The original word is unchanged.',
    color: '#e879f9',
    speed: 138,
  },

  // ── Lesson 9 ──
  {
    id:      9,
    title:   'User Input',
    concept: 'Reading from Scanner',
    frogIntro: [
      { text: 'Lesson 9 — Scanner! Programs can READ input from the user.' },
      { text: 'Import java.util.Scanner at the top — tools must be imported first.' },
      { text: 'Scanner sc = new Scanner(System.in); connects to the keyboard.' },
      { text: 'sc.nextLine() waits for the user to type and press Enter.' },
      { text: 'Always import Scanner before using it — and use System.in, not System.out!' },
    ],
    frogWrong: [
      'You must import java.util.Scanner before using it!',
      'System.in reads INPUT — System.out is for printing output!',
      'new Scanner() needs an argument — pass System.in for keyboard input!',
      'sc.nextLine() reads a whole line — sc.next() only reads one word!',
      'Scanner lives in java.util — not java.io or java.lang!',
    ],
    frogWin: [
      { text: 'Magnificent! Now thy programs can listen as well as speak!' },
      { text: 'Scanner is the gateway to interactive programs — import, create, read.' },
      { text: 'Remember: import first, new Scanner(System.in), then nextLine()!' },
    ],
    lines: [
      'import java.util.Scanner;',
      'public class Main {',
      '    public static void main(String[] args) {',
      '        Scanner sc = new Scanner(System.in);',
      '        String name = sc.nextLine();',
      '        System.out.println(\"Hello, \" + name);',
      '    }',
      '}',
    ],
    distractors: [
      'import java.io.Scanner;',
      '        Scanner sc = new Scanner(System.out);',
      '        Scanner sc = Scanner(System.in);',
      '        String name = sc.readLine();',
      '        String name = Scanner.nextLine();',
    ],
    output: 'Hello, <user input>',
    explanation: 'import java.util.Scanner makes the Scanner class available. new Scanner(System.in) connects it to the keyboard. sc.nextLine() reads everything the user types until they press Enter.',
    color: '#38bdf8',
    speed: 140,
  },

  // ── Lesson 10 ──
  {
    id:      10,
    title:   'Return Values',
    concept: 'Functions that Give Back',
    frogIntro: [
      { text: 'Lesson 10 — Return values! Functions can GIVE BACK a result.' },
      { text: 'int add(int a, int b) promises to return an int.' },
      { text: 'Inside, return a + b; sends the answer back to the caller.' },
      { text: 'In main, int result = add(3, 4); captures what comes back.' },
      { text: 'If you declare int, you MUST return an int — no skipping the return!' },
    ],
    frogWrong: [
      'void functions return nothing — use int (or another type) to return a value!',
      'The return type comes BEFORE the method name: int add() not add int()!',
      'You must capture the returned value: int result = add(3, 4);',
      'return must match the declared type — int method must return an int!',
      'Parameters go inside the parentheses with their types: int a, int b!',
    ],
    frogWin: [
      { text: 'Brilliant! Thy function reaches back through time to deliver an answer!' },
      { text: 'int before the method name is thy PROMISE — return keeps that promise.' },
      { text: 'Functions with return values are the building blocks of complex programs!' },
    ],
    lines: [
      'public class Main {',
      '    static int add(int a, int b) {',
      '        return a + b;',
      '    }',
      '    public static void main(String[] args) {',
      '        int result = add(3, 4);',
      '        System.out.println(result);',
      '    }',
      '}',
    ],
    distractors: [
      '    static void add(int a, int b) {',
      '    static int add(a, b) {',
      '        return;',
      '        int result = add();',
      '        System.out.println(add);',
    ],
    output: '7',
    explanation: 'static int add(...) says this function returns an integer. return a + b; computes 3+4=7 and sends it back. int result = add(3, 4); stores the 7. Then it prints 7.',
    color: '#facc15',
    speed: 143,
  },

  // ── Lesson 11 ──
  {
    id:      11,
    title:   'Else-If Chains',
    concept: 'Multiple Conditions',
    frogIntro: [
      { text: 'Lesson 11 — Else-If! What if there are more than two choices?' },
      { text: 'else if lets you chain extra conditions after an if.' },
      { text: 'Only the FIRST true branch runs — the rest are skipped!' },
      { text: 'A final else catches everything that didn\'t match any condition.' },
      { text: 'Order matters — place more specific checks BEFORE broader ones!' },
    ],
    frogWrong: [
      'elif is Python — Java spells it "else if" (two words)!',
      'else if must come AFTER an if block, not standalone!',
      'The final else has no condition — no parentheses needed!',
      'Each branch needs its own {} braces — do not omit them!',
      'elseif (one word) is PHP — Java uses "else if" with a space!',
    ],
    frogWin: [
      { text: 'Excellent decision-tree mastery!' },
      { text: 'if → else if → else is the ladder of choices in Java.' },
      { text: 'Only one branch fires — the first one whose condition is true.' },
    ],
    lines: [
      'public class Main {',
      '    public static void main(String[] args) {',
      '        int n = 7;',
      '        if (n > 10) {',
      '            System.out.println(\"Big\");',
      '        } else if (n > 5) {',
      '            System.out.println(\"Medium\");',
      '        } else {',
      '            System.out.println(\"Small\");',
      '        }',
      '    }',
      '}',
    ],
    distractors: [
      '        elif (n > 5) {',
      '        elseif (n > 5) {',
      '        else if n > 5 {',
      '        } else (n > 5) {',
      '            System.out.println(\"Tiny\");',
    ],
    output: 'Medium',
    explanation: 'n is 7. n > 10 is false (7 is not greater than 10). n > 5 is true (7 is greater than 5), so "Medium" prints. The else block is skipped because a branch already matched.',
    color: '#4ade80',
    speed: 148,
  },

  // ── Lesson 12 — Boss Level ──
  {
    id:      12,
    title:   'Array + Loop',
    concept: 'Combining Skills',
    frogIntro: [
      { text: 'BOSS LEVEL! Combining Arrays and For Loops — the ultimate duo.' },
      { text: 'Arrays store data. Loops process every element automatically.' },
      { text: 'for (int i = 0; i < nums.length; i++) walks every index.' },
      { text: 'nums[i] inside the loop accesses each element in turn.' },
      { text: 'This pattern — loop + array — is the foundation of almost all programs!' },
    ],
    frogWrong: [
      'nums.length (no brackets) gives the count — use that as your loop limit!',
      'Use nums[i] with the loop variable i — not nums[0] every time!',
      'i < nums.length stops AT the last valid index — i <= nums.length causes an error!',
      'The array declaration int[] goes BEFORE the loop, not inside it!',
      'Combining arrays and loops is the key pattern — do not separate them!',
    ],
    frogWin: [
      { text: 'LEGENDARY! Thou hast mastered the array-loop combination!' },
      { text: 'This pattern — declare array, loop with length, access with index — is everywhere in real code.' },
      { text: 'Thou art no longer an apprentice. Thou art a coder of the Whispering Forest!' },
      { text: 'From Hello World to loops and arrays — what a journey!' },
    ],
    lines: [
      'public class Main {',
      '    public static void main(String[] args) {',
      '        int[] nums = {5, 10, 15};',
      '        for (int i = 0; i < nums.length; i++) {',
      '            System.out.println(nums[i]);',
      '        }',
      '    }',
      '}',
    ],
    distractors: [
      '        int nums = {5, 10, 15};',
      '        for (int i = 0; i <= nums.length; i++) {',
      '        for (int i = 1; i < nums.length; i++) {',
      '            System.out.println(nums[0]);',
      '        int[] nums = [5, 10, 15];',
    ],
    output: '5\n10\n15',
    explanation: 'int[] nums = {5, 10, 15} stores three numbers. The for loop runs while i < 3 (nums.length). Each time, nums[i] prints: nums[0]=5, nums[1]=10, nums[2]=15.',
    color: '#c084fc',
    speed: 155,
  },
];

// ─── Language variants ────────────────────────────────────────────────────────
// Each language provides an alternate "Hello World" lesson (Lesson 1 only).
// Other lessons keep Java but the selector educates players on syntax differences.
export const LANGUAGES = [
  {
    id: 'java', label: 'Java', icon: '☕',
    helloLines: [
      'public class Main {',
      '    public static void main(String[] args) {',
      '        System.out.println("Hello, World!");',
      '    }',
      '}',
    ],
    helloDistractors: [
      'console.log("Hello, World!");',
      'print("Hello, World!")',
      'printf("Hello, World!\\n");',
      'echo "Hello, World!";',
      'System.in.println("Hello");',
    ],
    helloOutput: 'Hello, World!',
    helloExplanation: 'Java uses System.out.println() inside a public static void main method. Every Java program needs a class wrapper.',
  },
  {
    id: 'python', label: 'Python', icon: '🐍',
    helloLines: [
      'def main():',
      '    print("Hello, World!")',
      '',
      'if __name__ == "__main__":',
      '    main()',
    ],
    helloDistractors: [
      'System.out.println("Hello");',
      'console.log("Hello")',
      'printf("Hello\\n");',
      'def main {',
      'println("Hello")',
    ],
    helloOutput: 'Hello, World!',
    helloExplanation: 'Python uses print() — no semicolons, no class required! Indentation (spaces) defines code blocks.',
  },
  {
    id: 'c', label: 'C', icon: '⚙',
    helloLines: [
      '#include <stdio.h>',
      '',
      'int main() {',
      '    printf("Hello, World!\\n");',
      '    return 0;',
      '}',
    ],
    helloDistractors: [
      'System.out.println("Hello");',
      'print("Hello")',
      '#include <iostream>',
      'void main() {',
      'println("Hello")',
    ],
    helloOutput: 'Hello, World!',
    helloExplanation: 'C uses printf() from stdio.h. int main() returns 0 on success. Every statement ends with a semicolon.',
  },
  {
    id: 'cpp', label: 'C++', icon: '⚡',
    helloLines: [
      '#include <iostream>',
      'using namespace std;',
      '',
      'int main() {',
      '    cout << "Hello, World!" << endl;',
      '    return 0;',
      '}',
    ],
    helloDistractors: [
      '#include <stdio.h>',
      'System.out.println("Hello");',
      'printf("Hello")',
      'cout("Hello")',
      'print("Hello")',
    ],
    helloOutput: 'Hello, World!',
    helloExplanation: 'C++ uses cout with the << stream operator. #include <iostream> provides input/output. namespace std avoids typing "std::" everywhere.',
  },
  {
    id: 'js', label: 'JS', icon: '🟡',
    helloLines: [
      'function main() {',
      '    console.log("Hello, World!");',
      '}',
      '',
      'main();',
    ],
    helloDistractors: [
      'System.out.println("Hello");',
      'print("Hello")',
      'printf("Hello\\n");',
      'println("Hello")',
      'def main():',
    ],
    helloOutput: 'Hello, World!',
    helloExplanation: 'JavaScript uses console.log() in browsers and Node.js. No types required — just function and call!',
  },
  {
    id: 'csharp', label: 'C#', icon: '🎵',
    helloLines: [
      'using System;',
      '',
      'class Program {',
      '    static void Main() {',
      '        Console.WriteLine("Hello, World!");',
      '    }',
      '}',
    ],
    helloDistractors: [
      'System.out.println("Hello");',
      'printf("Hello\\n");',
      'console.log("Hello")',
      'print("Hello")',
      'public static void main(String[] args) {',
    ],
    helloOutput: 'Hello, World!',
    helloExplanation: 'C# uses Console.WriteLine(). It looks like Java but uses "using System" instead of imports. The entry point is static void Main().',
  },
];
const CATCHER_W = 820;   // wider canvas — fits 2-col layout well
const CATCHER_H = 520;   // taller for more play space
const BUCKET_W  = 120;   // narrower bucket — more skill required
const BUCKET_H  = 38;    // slightly shorter
const BLOCK_W   = 300;   // explicit block width (was hardcoded 260)
const BLOCK_H   = 42;    // slightly taller blocks
const SPAWN_INTERVAL_BASE = 1500; // ms between spawns

// ─── Utility ──────────────────────────────────────────────────────────────────
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function CodingCatcher({ onBack }) {
  // Screen: 'menu' | 'intro' | 'play' | 'review' | 'complete'
  const [screen,       setScreen]       = useState('menu');
  const [lessonIdx,    setLessonIdx]    = useState(CC.lvIdx || 0);
  const [selectedLang, setSelectedLang] = useState('java');
  const [dlgIdx,       setDlgIdx]       = useState(0);
  const [dlgLines,     setDlgLines]     = useState([]);
  const [dlgCallback,  setDlgCallback]  = useState(null);
  const [playMode,     setPlayMode]     = useState('builder'); // 'builder' | 'bubble'

  // Play state
  const [score,        setScore]        = useState(0);
  const [lives,        setLives]        = useState(3);
  const [combo,        setCombo]        = useState(0);
  const [caught,       setCaught]       = useState([]);   // indices of caught lines
  const [builtLines,   setBuiltLines]   = useState([]);   // actual text of caught lines
  const [feedback,     setFeedback]     = useState(null); // { text, good, frog? }
  const [nextHint,     setNextHint]     = useState('');
  const [complete,     setComplete]     = useState(false);
  const wrongIdxRef    = useRef(0);
  const codeConsoleRef = useRef(null);

  const canvasRef  = useRef(null);
  const stateRef   = useRef({
    blocks:    [],
    bucketX:   CATCHER_W / 2 - BUCKET_W / 2,
    lastSpawn: 0,
    combo:     0,
    caught:    [],
    lives:     3,
    score:     0,
    running:   false,
    flashColor: '',
    flashAlpha: 0,
    shakeT:    0,
    particles: [],
  });
  const rafRef     = useRef(null);
  const keysRef    = useRef({ left: false, right: false });

  const lesson = CC_LESSONS[lessonIdx] || CC_LESSONS[0];

  // For Lesson 1 (Hello World), swap content based on selected language
  const activeLang = LANGUAGES.find(l => l.id === selectedLang) || LANGUAGES[0];
  const activeLessonData = (lessonIdx === 0 && activeLang)
    ? {
        ...lesson,
        lines:       activeLang.helloLines.filter(l => l !== ''),
        distractors: activeLang.helloDistractors,
        output:      activeLang.helloOutput,
        explanation: activeLang.helloExplanation,
      }
    : lesson;

  // Ref always in sync — RAF loop reads this instead of stale closure values
  const activeLessonRef = useRef(activeLessonData);
  activeLessonRef.current = activeLessonData;   // update every render

  // Color ref — avoids stale closure in RAF without triggering restarts
  const lessonColorRef = useRef(lesson.color);
  lessonColorRef.current = lesson.color;
  const handleLangChange = useCallback((langId) => {
    setSelectedLang(langId);
    // If on lesson 1, restart it so new language lines load immediately
    if (lessonIdx === 0 && screen === 'playing') {
      const s = stateRef.current;
      s.blocks = []; s.caught = []; s.running = true;
      s.flashAlpha = 0; s.shakeT = 0; s.particles = [];
      s.lastSpawn = 0;
      setCaught([]); setBuiltLines([]); setFeedback(null); setCombo(0);
      setScore(0); setLives(3);
      // nextHint will update on next render via activeLessonRef
    }
  }, [lessonIdx, screen]);

  // ── Dialogue helper ───────────────────────────────────────────────────────
  const showDialogue = useCallback((lines, onDone) => {
    setDlgLines(lines);
    setDlgIdx(0);
    setDlgCallback(() => onDone);
    setScreen('dialogue');
  }, []);

  const advanceDialogue = useCallback(() => {
    setDlgIdx(prev => {
      if (prev + 1 >= dlgLines.length) {
        // Dismiss dialogue: switch to playing and immediately enable the game loop
        stateRef.current.running = true;   // set BEFORE screen changes so tick sees it
        setScreen('playing');
        if (dlgCallback) dlgCallback();    // fire win/intro callback synchronously
        return 0;
      }
      return prev + 1;
    });
  }, [dlgLines, dlgCallback]);

  // ── Start a lesson ────────────────────────────────────────────────────────
  const startLesson = useCallback((idx) => {
    const ls = CC_LESSONS[idx];
    if (!ls) return;
    setLessonIdx(idx);
    CC.lvIdx = idx;
    wrongIdxRef.current = 0;

    const s = stateRef.current;
    // Reset all game state — running stays false until dialogue is dismissed
    s.blocks = []; s.caught = []; s.lives = 3; s.score = 0;
    s.combo = 0; s.lastSpawn = 0; s.running = false;
    s.flashColor = ''; s.flashAlpha = 0; s.shakeT = 0; s.particles = [];
    s.bucketX = CATCHER_W / 2 - BUCKET_W / 2;
    setScore(0); setLives(3); setCombo(0); setCaught([]);
    setBuiltLines([]); setFeedback(null); setComplete(false);

    // Use activeLessonRef to get language-aware first hint
    const activeLines = activeLessonRef.current.lines;
    setNextHint(activeLines[0] || ls.lines[0]);

    // Show frog intro dialogue — running is set to true when user dismisses it
    showDialogue(ls.frogIntro, null);
  }, [showDialogue]);

  // ── Gameplay RAF loop ─────────────────────────────────────────────────────
  // Runs whenever we're on the playing or dialogue screen.
  // "running" flag (in stateRef) gates all gameplay logic — the loop itself
  // must be alive even on 'dialogue' so the canvas draws the background.
  useEffect(() => {
    // Only run the loop on active game screens — not menu/review/gameover
    if (screen !== 'playing' && screen !== 'dialogue') return;
    const canvas = canvasRef.current;
    if (!canvas) {
      console.warn('[CodingCatcher] canvas not ready');
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      console.warn('[CodingCatcher] could not get 2d context');
      return;
    }
    let last = performance.now();
    console.log('[CodingCatcher] RAF loop starting — screen:', screen, 'running:', stateRef.current.running);

    function spawnBlock(now) {
      const s = stateRef.current;
      const ls = activeLessonRef.current;
      // Guard: lesson data must be valid before spawning
      if (!ls || !ls.lines || !ls.lines.length || !ls.distractors) return;

      const needed = ls.lines.filter((_, i) => !s.caught.includes(i));
      if (!needed.length) return;

      if (s.blocks.length === 0) console.log('[CodingCatcher] Spawning first block');

      // 60% chance correct, 40% distractor
      const isCorrect = Math.random() < 0.6 && needed.length > 0;
      let text, correctIdx;

      if (isCorrect) {
        // Pick the NEXT uncaught line or a random uncaught one
        const nextIdx = ls.lines.findIndex((_, i) => !s.caught.includes(i));
        correctIdx = nextIdx;
        text = ls.lines[nextIdx];
      } else {
        text = shuffle(ls.distractors)[0];
        correctIdx = -1;
      }

      s.blocks.push({
        x:          Math.random() * (CATCHER_W - BLOCK_W - 20) + 10,
        y:          -BLOCK_H,
        text,
        correctIdx,
        speed:      ls.speed * (0.85 + Math.random() * 0.3),
        caught:     false,
        missed:     false,
        glowAlpha:  0,
        glowColor:  isCorrect ? '#22c55e' : '#ef4444',
      });
      s.lastSpawn = now;
    }

    function onCatch(block) {
      const s = stateRef.current;
      const ls = activeLessonRef.current;
      if (!ls || !ls.lines) return;   // guard against undefined lesson data
      block.caught = true;

      // Which line does the player need NEXT?
      const nextNeeded = ls.lines.findIndex((_, i) => !s.caught.includes(i));
      const isRight    = block.correctIdx === nextNeeded && block.correctIdx !== -1;
      const isDistract = block.correctIdx === -1;

      if (isRight) {
        // ── Correct catch ───────────────────────────────────────────────────
        s.caught = [...s.caught, block.correctIdx];
        s.combo++;
        const bonus = s.combo >= 4 ? Math.floor(s.combo * 60) : s.combo >= 2 ? 130 : 100;
        s.score += bonus;
        s.flashColor = '#22c55e'; s.flashAlpha = 0.14;
        // Pop burst — bigger and brighter than wrong catches
        spawnParticles(block.x + BLOCK_W / 2, block.y + BLOCK_H / 2, '#22c55e', 14);
        // Floating "+points" text particle
        s.particles.push({ x: block.x + BLOCK_W / 2, y: block.y, vx: 0, vy: -55, life: 1.2, color: '#86efac', size: 0, label: `+${bonus}` });
        setCaught([...s.caught]);
        setBuiltLines(prev => [...prev, block.text]);
        setScore(s.score);
        setCombo(s.combo);

        const nextIdx = ls.lines.findIndex((_, i) => !s.caught.includes(i));
        setNextHint(nextIdx !== -1 ? ls.lines[nextIdx] : '');

        const comboMsg = s.combo >= 4
          ? `🔥 COMBO x${s.combo}! +${bonus} pts`
          : s.combo >= 2 ? `✦ x${s.combo} streak! +${bonus} pts` : `✓ Correct! +${bonus} pts`;
        setFeedback({ text: comboMsg, good: true });

        if (s.caught.length >= ls.lines.length) {
          s.running = false;
          setNextHint('');
          setTimeout(() => showDialogue(ls.frogWin, () => setScreen('review')), 500);
        }

      } else if (isDistract) {
        // ── Distractor caught ────────────────────────────────────────────────
        s.lives = Math.max(0, s.lives - 1);
        s.combo = 0;
        s.shakeT = 0.4;
        s.flashColor = '#ef4444'; s.flashAlpha = 0.30;
        spawnParticles(block.x + BLOCK_W / 2, block.y, '#ef4444', 8);
        setLives(s.lives);
        setCombo(0);

        // Rotate through frog's wrong-catch commentary
        const wrongMsgs = ls.frogWrong || ['Not quite! That line does not belong.'];
        const frogMsg   = wrongMsgs[wrongIdxRef.current % wrongMsgs.length];
        wrongIdxRef.current++;
        setFeedback({ text: `🐸 ${frogMsg}`, good: false, frog: true });

        if (s.lives <= 0) { s.running = false; setTimeout(() => setScreen('gameover'), 400); }

      } else {
        // ── Right line, wrong order ──────────────────────────────────────────
        s.lives = Math.max(0, s.lives - 1);
        s.combo = 0;
        s.shakeT = 0.32;
        s.flashColor = '#f59e0b'; s.flashAlpha = 0.22;
        setLives(s.lives);
        setCombo(0);

        // Tell player what they actually need next
        const nextLine = nextNeeded !== -1 ? ls.lines[nextNeeded] : '?';
        setFeedback({
          text: `⚠ Right line, wrong order! Next needed: "${nextLine.trim()}"`,
          good: false,
        });

        if (s.lives <= 0) { s.running = false; setTimeout(() => setScreen('gameover'), 400); }
      }
    }

    function spawnParticles(x, y, color, n) {
      const s = stateRef.current;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 60 + Math.random() * 120;
        s.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.8, color });
      }
    }

    function tick(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const s = stateRef.current;
      const ls = activeLessonRef.current;

      // Guard: don't update gameplay if lesson data isn't ready
      if (!ls || !ls.lines || !ls.lines.length) {
        // Still draw a background frame so canvas isn't black
        ctx.fillStyle = '#06090f';
        ctx.fillRect(0, 0, CATCHER_W, CATCHER_H);
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      const SPEED = 200;

      // Bucket movement
      if (keysRef.current.left)  s.bucketX = Math.max(0, s.bucketX - SPEED * dt);
      if (keysRef.current.right) s.bucketX = Math.min(CATCHER_W - BUCKET_W, s.bucketX + SPEED * dt);

      if (s.running) {
        // Spawn
        const interval = SPAWN_INTERVAL_BASE - lessonIdx * 80;
        if (now - s.lastSpawn > interval) spawnBlock(now);

        // Move blocks
        s.blocks.forEach(b => {
          if (!b.caught && !b.missed) {
            b.y += b.speed * dt;

            // Catch check
            const bx2 = b.x + BLOCK_W;
            const by2 = b.y + BLOCK_H;
            const catchY = CATCHER_H - 80;
            if (by2 >= catchY && b.y < catchY + BUCKET_H &&
                b.x + 20 < s.bucketX + BUCKET_W && bx2 - 20 > s.bucketX) {
              onCatch(b);
            }

            // Missed
            if (b.y > CATCHER_H + 10) {
              b.missed = true;
              // Penalise only missing a correct line
              if (b.correctIdx !== -1 && ls.lines.findIndex((_, i) => !s.caught.includes(i)) === b.correctIdx) {
                setFeedback({ text: 'Line escaped! Keep the bucket moving.', good: false });
              }
            }
          }
        });
        s.blocks = s.blocks.filter(b => !b.missed);
      }

      // Flash + shake decay
      if (s.flashAlpha > 0) s.flashAlpha = Math.max(0, s.flashAlpha - dt * 2.5);
      if (s.shakeT > 0)     s.shakeT    = Math.max(0, s.shakeT - dt * 2);

      // Particles
      s.particles.forEach(p => {
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vy += 160 * dt; p.life -= dt * 1.4;
      });
      s.particles = s.particles.filter(p => p.life > 0);

      // ── Draw ──────────────────────────────────────────────────────────────
      const shakeX = s.shakeT > 0 ? Math.sin(now * 0.05) * s.shakeT * 10 : 0;
      const shakeY = s.shakeT > 0 ? Math.cos(now * 0.04) * s.shakeT * 6 : 0;

      ctx.clearRect(0, 0, CATCHER_W, CATCHER_H);

      // ── Background gradient ──
      const bgGrad = ctx.createLinearGradient(0, 0, 0, CATCHER_H);
      bgGrad.addColorStop(0, '#06090f');
      bgGrad.addColorStop(1, '#08112a');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CATCHER_W, CATCHER_H);

      // ── Animated background dots (ambient particles) ──
      for (let i = 0; i < 24; i++) {
        const seed = i * 137.508;
        const bx2 = ((seed * 47 + now * 0.008 * (0.3 + (i % 4) * 0.15)) % CATCHER_W + CATCHER_W) % CATCHER_W;
        const by2 = ((seed * 71 - now * 0.005 * (0.2 + (i % 3) * 0.1)) % CATCHER_H + CATCHER_H) % CATCHER_H;
        const a2  = (Math.sin(now * 0.002 + seed * 0.04) * 0.4 + 0.5) * 0.15;
        ctx.globalAlpha = a2;
        ctx.fillStyle = i % 3 === 0 ? '#4080c0' : '#204060';
        ctx.beginPath(); ctx.arc(bx2, by2, 1.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;

      // ── Grid lines (slightly brighter than before) ──
      ctx.strokeStyle = 'rgba(40,65,110,0.35)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < CATCHER_W; gx += 70) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, CATCHER_H); ctx.stroke();
      }
      for (let gy = 0; gy < CATCHER_H; gy += 50) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(CATCHER_W, gy); ctx.stroke();
      }

      // ── Catch zone line ──
      const catchY = CATCHER_H - 80;
      ctx.strokeStyle = `${lessonColorRef.current}40`;
      ctx.lineWidth   = 1;
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(0, catchY); ctx.lineTo(CATCHER_W, catchY); ctx.stroke();
      ctx.setLineDash([]);

      ctx.save();
      ctx.translate(shakeX, shakeY);

      // ── Falling blocks ──
      s.blocks.forEach(b => {
        if (b.caught) return;
        const isNextCorrect = b.correctIdx === ls.lines.findIndex((_, i) => !s.caught.includes(i));
        const isDistractor  = b.correctIdx === -1;

        // Subtle pulse for next-correct block
        const pulse = isNextCorrect ? (Math.sin(now * 0.005) * 0.5 + 0.5) * 0.3 + 0.7 : 1;

        // Block shadow
        ctx.shadowColor = isDistractor ? '#ef4444' : isNextCorrect ? '#22c55e' : 'transparent';
        ctx.shadowBlur  = isDistractor ? 12 : isNextCorrect ? 16 * pulse : 0;

        // Block bg gradient
        const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + BLOCK_H);
        if (isDistractor) {
          grad.addColorStop(0, 'rgba(90,12,12,0.92)');
          grad.addColorStop(1, 'rgba(55,8,8,0.92)');
        } else if (isNextCorrect) {
          grad.addColorStop(0, 'rgba(12,40,22,0.95)');
          grad.addColorStop(1, 'rgba(8,28,16,0.95)');
        } else {
          grad.addColorStop(0, 'rgba(10,28,58,0.90)');
          grad.addColorStop(1, 'rgba(7,18,40,0.90)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.roundRect(b.x, b.y, BLOCK_W, BLOCK_H, 5); ctx.fill();
        ctx.shadowBlur = 0;

        // Border
        ctx.strokeStyle = isDistractor
          ? `rgba(239,68,68,${0.55 + pulse * 0.15})`
          : isNextCorrect
            ? `rgba(34,197,94,${0.5 + pulse * 0.3})`
            : 'rgba(50,80,140,0.45)';
        ctx.lineWidth = isNextCorrect ? 2 : 1.5;
        ctx.beginPath(); ctx.roundRect(b.x, b.y, BLOCK_W, BLOCK_H, 5); ctx.stroke();

        // Left colour strip
        ctx.fillStyle = isDistractor ? '#ef444460' : isNextCorrect ? '#22c55e70' : '#3b82f640';
        ctx.beginPath(); ctx.roundRect(b.x, b.y, 4, BLOCK_H, [5, 0, 0, 5]); ctx.fill();

        // ── Text (clipped to block width) ──
        ctx.save();
        ctx.beginPath(); ctx.rect(b.x + 10, b.y, BLOCK_W - 18, BLOCK_H); ctx.clip();
        ctx.fillStyle = isDistractor ? '#fca5a5' : isNextCorrect ? '#86efac' : '#c8d8f0';
        ctx.font = `${isNextCorrect ? '600' : '500'} 12px 'Fira Code', monospace`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.text, b.x + 12, b.y + BLOCK_H / 2);
        ctx.restore();

        // "AVOID" badge on distractors
        if (isDistractor) {
          ctx.fillStyle = 'rgba(239,68,68,0.8)';
          ctx.font = 'bold 8px sans-serif';
          ctx.textAlign = 'right';
          ctx.fillText('✕', b.x + BLOCK_W - 8, b.y + BLOCK_H / 2 + 3);
          ctx.textAlign = 'left';
        }
      });

      // ── Bucket (smaller, cleaner) ──
      const bx = s.bucketX;
      const by = catchY;
      const bucketGlow = Math.sin(now * 0.004) * 0.5 + 0.5;

      // Bucket glow halo
      ctx.shadowColor = lessonColorRef.current;
      ctx.shadowBlur  = 20 * (0.6 + bucketGlow * 0.4);
      const bucketGrad = ctx.createLinearGradient(bx, by, bx, by + BUCKET_H);
      bucketGrad.addColorStop(0, `${lessonColorRef.current}35`);
      bucketGrad.addColorStop(1, `${lessonColorRef.current}18`);
      ctx.fillStyle = bucketGrad;
      ctx.beginPath(); ctx.roundRect(bx, by, BUCKET_W, BUCKET_H, 6); ctx.fill();

      ctx.strokeStyle = lessonColorRef.current;
      ctx.lineWidth   = 2;
      ctx.beginPath(); ctx.roundRect(bx, by, BUCKET_W, BUCKET_H, 6); ctx.stroke();
      ctx.shadowBlur  = 0;

      // Bucket icon
      ctx.fillStyle   = lessonColorRef.current;
      ctx.font        = 'bold 10px sans-serif';
      ctx.textAlign   = 'center';
      ctx.textBaseline= 'middle';
      ctx.fillText('▲ CATCH', bx + BUCKET_W / 2, by + BUCKET_H / 2);
      ctx.textBaseline= 'alphabetic';
      ctx.textAlign   = 'left';

      // ── Particles ──
      s.particles.forEach(p => {
        if (p.label) {
          // Floating "+points" text
          ctx.globalAlpha = Math.min(1, p.life * 1.5);
          ctx.shadowColor = p.color; ctx.shadowBlur = 8;
          ctx.fillStyle   = p.color;
          ctx.font        = 'bold 14px "Fira Code", monospace';
          ctx.textAlign   = 'center';
          ctx.fillText(p.label, p.x, p.y);
          ctx.textAlign   = 'left';
          ctx.shadowBlur  = 0;
        } else {
          ctx.globalAlpha = Math.max(0, p.life * 0.9);
          ctx.shadowColor = p.color; ctx.shadowBlur = 4;
          ctx.fillStyle   = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
        }
      });
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;

      // ── Screen flash ──
      if (s.flashAlpha > 0) {
        ctx.fillStyle   = s.flashColor;
        ctx.globalAlpha = s.flashAlpha;
        ctx.fillRect(0, 0, CATCHER_W, CATCHER_H);
        ctx.globalAlpha = 1;
      }

      ctx.restore();

      // ── Progress bar ──
      const total = ls.lines.length;
      const done  = s.caught.length;
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fillRect(0, CATCHER_H - 5, CATCHER_W, 5);
      if (done > 0) {
        const pgGrad = ctx.createLinearGradient(0, 0, CATCHER_W, 0);
        pgGrad.addColorStop(0, lessonColorRef.current);
        pgGrad.addColorStop(1, lessonColorRef.current + 'aa');
        ctx.fillStyle = pgGrad;
        ctx.fillRect(0, CATCHER_H - 5, (done / total) * CATCHER_W, 5);
      }

      rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  // screen: loop must restart when dialogue→playing so the new canvas frame fires
  // lessonIdx: new lesson = new lesson data
  // selectedLang: language change rebuilds activeLessonData
  // showDialogue: stable useCallback ref, listed for exhaustive-deps compliance
  }, [screen, lessonIdx, selectedLang, showDialogue]);

  // ── Keyboard ──────────────────────────────────────────────────────────────
  useEffect(() => {
    function kd(e) {
      if (e.key === 'ArrowLeft'  || e.key === 'a') keysRef.current.left  = true;
      if (e.key === 'ArrowRight' || e.key === 'd') keysRef.current.right = true;
    }
    function ku(e) {
      if (e.key === 'ArrowLeft'  || e.key === 'a') keysRef.current.left  = false;
      if (e.key === 'ArrowRight' || e.key === 'd') keysRef.current.right = false;
    }
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup',   ku);
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }, []);

  // ── Touch / Mouse bucket drag ──────────────────────────────────────────────
  const handleMouseMove = useCallback((e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = (e.clientX - rect.left) * (CATCHER_W / rect.width);
    stateRef.current.bucketX = Math.max(0, Math.min(CATCHER_W - BUCKET_W, mx - BUCKET_W / 2));
  }, []);

  // ── Auto-scroll code console when new lines added ─────────────────────────
  useEffect(() => {
    if (codeConsoleRef.current) {
      codeConsoleRef.current.scrollTop = codeConsoleRef.current.scrollHeight;
    }
  }, [builtLines]);

  // ── Feedback auto-clear ────────────────────────────────────────────────────
  useEffect(() => {
    if (!feedback) return;
    const t = setTimeout(() => setFeedback(null), 2200);
    return () => clearTimeout(t);
  }, [feedback]);

  // ── Language selector bar ─────────────────────────────────────────────────
  function renderLangBar(compact) {
    return (
      <div style={{ ...S.langBar, ...(compact ? S.langBarCompact : {}) }}>
        {!compact && <span style={S.langBarLabel}>🌐 Language:</span>}
        {LANGUAGES.map(lang => (
          <button
            key={lang.id}
            style={{
              ...S.langBtn,
              ...(selectedLang === lang.id ? S.langBtnActive : {}),
            }}
            onClick={() => handleLangChange(lang.id)}
            title={`Switch to ${lang.label}`}
          >
            <span style={{ marginRight: 3 }}>{lang.icon}</span>
            {lang.label}
          </button>
        ))}
        {lessonIdx > 0 && (
          <span style={S.langNote}>* L1 only — other levels use Java</span>
        )}
      </div>
    );
  }

  // ── Render helpers ────────────────────────────────────────────────────────
  function renderMenu() {
    return (
      <div style={S.screen}>
        <div style={S.eyebrow}>🐸 Coding Catcher</div>
        <h1 style={S.title}>SELECT A LESSON</h1>
        <p style={S.subtitle}>Catch code lines in order to build real programs</p>
        {renderLangBar(false)}

        {/* ── Mode toggle ── */}
        <div style={S.modeToggle}>
          {[
            { id: 'builder', icon: '⌨', label: 'Code Builder', desc: 'Catch falling blocks' },
            { id: 'bubble',  icon: '🫧', label: 'Code Popper',  desc: 'Click glowing bubbles' },
          ].map(m => (
            <div
              key={m.id}
              style={{
                ...S.modeCard,
                borderColor: playMode === m.id ? '#60a5fa' : 'rgba(30,45,80,0.7)',
                background: playMode === m.id ? 'rgba(96,165,250,0.12)' : 'rgba(8,14,28,0.7)',
                boxShadow: playMode === m.id ? '0 0 18px rgba(96,165,250,0.2)' : 'none',
              }}
              onClick={() => setPlayMode(m.id)}
            >
              <div style={{ fontSize: 22, marginBottom: 4 }}>{m.icon}</div>
              <div style={{ fontFamily: "'Cinzel',serif", fontSize: 10, fontWeight: 700, color: playMode === m.id ? '#93c5fd' : '#c8d8f0', letterSpacing: '0.1em', textTransform: 'uppercase' }}>{m.label}</div>
              <div style={{ fontFamily: "'EB Garamond',serif", fontSize: 11, fontStyle: 'italic', color: 'rgba(160,180,210,0.55)', marginTop: 2 }}>{m.desc}</div>
            </div>
          ))}
        </div>

        {playMode === 'bubble' ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, width: '100%' }}>
            <p style={{ ...S.subtitle, maxWidth: 480, textAlign: 'center', marginBottom: 4 }}>
              Bubbles drift across the screen. Click the glowing code bubbles in the correct order to build the program!
            </p>
            <div style={S.lessonGrid}>
              {CC_LESSONS.map((ls, i) => {
                const unlocked = true; // All levels unlocked in Code Popper
                return (
                  <div
                    key={ls.id}
                    style={{
                      ...S.lessonCard,
                      borderColor: ls.color + '80',
                      cursor: 'pointer',
                    }}
                    onClick={() => {
                      setLessonIdx(i);
                      CC.lvIdx = i;
                      setScreen('bubble');
                    }}
                  >
                    <div style={{ ...S.lessonNum, color: ls.color }}>L{ls.id}</div>
                    <div style={S.lessonTitle}>{ls.title}</div>
                    <div style={S.lessonConcept}>{ls.concept}</div>
                    {i === 11 && <div style={{ ...S.lessonBadge, background: ls.color + '22', color: ls.color }}>BOSS</div>}
                    {i === 0 && <div style={{ ...S.lessonBadge, background: ls.color + '22', color: ls.color }}>START HERE</div>}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div style={S.lessonGrid}>
            {CC_LESSONS.map((ls, i) => {
              const unlocked = i === 0 || (CC.lvIdx || 0) >= i;
              return (
                <div
                  key={ls.id}
                  style={{
                    ...S.lessonCard,
                    borderColor: unlocked ? ls.color + '80' : '#1e2d50',
                    opacity: unlocked ? 1 : 0.4,
                    cursor: unlocked ? 'pointer' : 'default',
                  }}
                  onClick={unlocked ? () => startLesson(i) : undefined}
                >
                  <div style={{ ...S.lessonNum, color: ls.color }}>L{ls.id}</div>
                  <div style={S.lessonTitle}>{ls.title}</div>
                  <div style={S.lessonConcept}>{ls.concept}</div>
                  {i === 0 && <div style={{ ...S.lessonBadge, background: ls.color + '22', color: ls.color }}>START HERE</div>}
                </div>
              );
            })}
          </div>
        )}

        <button style={S.backBtn} onClick={onBack}>◀ Back to Menu</button>
      </div>
    );
  }

  function renderDialogue() {
    const line = dlgLines[dlgIdx] || {};
    return (
      <div style={S.screen}>
        {/* Canvas still renders in background */}
        <div style={S.canvasWrap}>
          <canvas ref={canvasRef} width={CATCHER_W} height={CATCHER_H} style={S.canvas}
            onMouseMove={handleMouseMove} />
        </div>

        {/* Dialogue box */}
        <div style={S.dlgBox} onClick={advanceDialogue}>
          <div style={S.dlgAvatar}>🐸</div>
          <div style={S.dlgContent}>
            <div style={S.dlgWho}>Ribbit the Mentor</div>
            <div style={S.dlgText}>{line.text}</div>
            <div style={S.dlgNext}>
              {dlgIdx < dlgLines.length - 1 ? '▼ Continue' : '▼ Begin!'}
            </div>
          </div>
        </div>
      </div>
    );
  }

  function renderPlaying() {
    // Build the live preview — lines caught so far inside the class template
    const lessonLines = activeLessonData.lines;
    const indent = '        '; // 8 spaces = inside main()

    return (
      <div style={S.playScreen}>

        {/* ── Top header bar ── */}
        <div style={S.header}>
          <div style={S.headerLeft}>
            <span style={{ ...S.badge, borderColor: lesson.color, color: lesson.color }}>
              L{lesson.id}: {lesson.title}
            </span>
            <span style={S.concept}>{lesson.concept}</span>
          </div>
          {/* Language switcher — compact, only visible on lesson 1 */}
          {lessonIdx === 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1, justifyContent: 'center' }}>
              {LANGUAGES.map(lang => (
                <button
                  key={lang.id}
                  style={{
                    ...S.langBtn,
                    ...(selectedLang === lang.id ? S.langBtnActive : {}),
                    padding: '2px 7px', fontSize: 10,
                  }}
                  onClick={() => handleLangChange(lang.id)}
                >
                  {lang.icon} {lang.label}
                </button>
              ))}
            </div>
          )}
          <div style={S.headerRight}>
            <span style={S.stat}>{'❤'.repeat(lives)}{'🖤'.repeat(Math.max(0, 3 - lives))}</span>
            <span style={S.stat}>⭐ {score}</span>
            {combo >= 2 && <span style={{ ...S.stat, color: '#f59e0b', fontWeight: 700 }}>🔥 x{combo}</span>}
            <button style={S.exitBtn} onClick={() => setScreen('menu')}>✕</button>
          </div>
        </div>

        {/* ── CATCH NEXT hint ── */}
        {nextHint && (
          <div style={S.nextHintBar}>
            <span style={S.nextHintLabel}>🐸 CATCH NEXT →</span>
            <code style={{ ...S.nextHintCode, borderColor: lesson.color, color: lesson.color }}>
              {nextHint.trim()}
            </code>
          </div>
        )}

        {/* ── 2-column game area ── */}
        <div style={S.gameGrid}>

          {/* LEFT: Canvas game board */}
          <div style={S.gameLeft}>
            <canvas
              ref={canvasRef}
              width={CATCHER_W}
              height={CATCHER_H}
              style={S.canvas}
              onMouseMove={handleMouseMove}
            />

            {/* Progress dots */}
            <div style={S.progressRow}>
              {lessonLines.map((_, i) => {
                const done = caught.includes(i);
                return (
                  <div key={i} style={{
                    ...S.progressLine,
                    borderColor: done ? lesson.color : '#1e2d50',
                    color: done ? lesson.color : '#2a3a5a',
                    background: done ? lessonColorRef.current + '22' : 'transparent',
                  }}>
                    {done ? '✓' : (i + 1)}
                  </div>
                );
              })}
              <span style={S.progressLabel}>{caught.length}/{lessonLines.length} lines</span>
            </div>

            <div style={S.hint}>← → or A D or mouse to move the catcher  •  RED blocks = wrong!</div>
          </div>

          {/* RIGHT: Live Code Builder Panel */}
          <div style={S.codePanel}>
            <div style={S.codePanelHeader}>
              <span style={S.codePanelTitle}>⌨ Code Builder</span>
              <span style={{ ...S.codePanelTitle, fontSize: 10, color: '#3d4f6a', fontFamily: "'Fira Code',monospace" }}>
                {caught.length}/{lessonLines.length} lines
              </span>
            </div>

            {/* Scrollable code area */}
            <div ref={codeConsoleRef} style={S.codeArea}>
              <pre style={S.codeContent}>
                {/* Render each caught line with syntax highlight */}
                {builtLines.map((line, i) => (
                  <div key={i} style={{
                    ...S.codeLine,
                    // Highlight the most recently added line
                    background: i === builtLines.length - 1
                      ? `${lessonColorRef.current}18`
                      : 'transparent',
                    borderLeft: i === builtLines.length - 1
                      ? `2px solid ${lessonColorRef.current}`
                      : '2px solid transparent',
                  }}>
                    <span style={S.codeLineNum}>{i + 1}</span>
                    <span style={syntaxColor(line)}>{line}</span>
                  </div>
                ))}
                {/* Cursor blink on next empty slot */}
                {caught.length < lessonLines.length && (
                  <div style={{ ...S.codeLine, opacity: 0.35 }}>
                    <span style={S.codeLineNum}>{builtLines.length + 1}</span>
                    <span style={{ color: lesson.color, animation: 'cursorBlink 1s step-end infinite' }}>█</span>
                  </div>
                )}
              </pre>
            </div>

            {/* Output preview — shows lesson output once all caught */}
            {caught.length >= lessonLines.length && (
              <div style={S.outputPreview}>
                <div style={S.outputPreviewLabel}>▶ Output:</div>
                <pre style={S.outputPreviewText}>{activeLessonData.output}</pre>
              </div>
            )}

            {/* Clear / Run buttons */}
            <div style={S.codePanelBtns}>
              <button
                style={S.clearBtn}
                onClick={() => setBuiltLines([])}
                title="Clear built code (visual only)"
              >
                ✕ Clear
              </button>
              <button
                style={{
                  ...S.runBtn,
                  borderColor: lesson.color,
                  color: lesson.color,
                  boxShadow: caught.length >= lessonLines.length
                    ? `0 0 16px ${lessonColorRef.current}55` : 'none',
                  opacity: caught.length >= lessonLines.length ? 1 : 0.4,
                }}
                disabled={caught.length < lessonLines.length}
              >
                ▶ Run
              </button>
            </div>

            {/* Ribbit tip */}
            <div style={S.codePanelTip}>
              🐸 {caught.length === 0
                ? 'Catch the first line to start building!'
                : caught.length < lessonLines.length
                  ? `${lessonLines.length - caught.length} more line${lessonLines.length - caught.length > 1 ? 's' : ''} to go!`
                  : 'Program complete! Well done, brave coder!'}
            </div>
          </div>
        </div>

        {/* ── Feedback toast ── */}
        {feedback && (
          <div style={{
            ...S.feedback,
            background: feedback.frog
              ? 'rgba(212,175,55,0.12)'
              : feedback.good ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
            borderColor: feedback.frog
              ? 'rgba(212,175,55,0.4)'
              : feedback.good ? '#22c55e' : '#ef4444',
            color: feedback.frog ? '#fde68a' : feedback.good ? '#86efac' : '#fca5a5',
          }}>
            {feedback.text}
          </div>
        )}
      </div>
    );
  }

  // ── Syntax colour helper ──────────────────────────────────────────────────
  function syntaxColor(line) {
    const trimmed = line.trim();
    // Keywords
    if (/^(public|private|static|void|class|int|String|double|boolean|for|while|if|else|return|new)\b/.test(trimmed))
      return { color: '#c084fc' }; // purple keywords
    // Strings
    if (trimmed.includes('"'))
      return { color: '#86efac' }; // green strings
    // Method calls / braces
    if (trimmed.endsWith('{') || trimmed === '}')
      return { color: '#f59e0b' }; // amber braces
    // Comments
    if (trimmed.startsWith('//'))
      return { color: '#4a6a4a', fontStyle: 'italic' };
    return { color: '#c8d8f0' }; // default
  }

  function renderReview() {
    return (
      <div style={S.screen}>
        <div style={S.reviewBox}>
          <div style={S.eyebrow}>✦ Level Complete! ✦</div>
          <h2 style={{ ...S.title, fontSize: 22, marginBottom: 6 }}>{lesson.title}</h2>

          <div style={S.reviewScore}>
            <span style={S.scoreBig}>⭐ {score}</span>
            <span style={S.scoreLabel}>points</span>
          </div>

          {/* Full program */}
          <div style={S.programBox}>
            <div style={S.programLabel}>✦ Your complete program:</div>
            <pre style={S.programCode}>
              {activeLessonData.lines.join('\n')}
            </pre>
          </div>

          {/* Output */}
          <div style={S.outputBox}>
            <div style={S.outputLabel}>▶ Output:</div>
            <pre style={S.outputText}>{activeLessonData.output}</pre>
          </div>

          {/* Explanation */}
          <div style={S.explanationBox}>
            <span style={S.frogIcon}>🐸</span>
            <p style={S.explanationText}>{activeLessonData.explanation}</p>
          </div>

          <div style={S.reviewBtns}>
            {lessonIdx + 1 < CC_LESSONS.length && (
              <button
                style={{ ...S.btn, borderColor: lesson.color, color: lesson.color }}
                onClick={() => startLesson(lessonIdx + 1)}
              >
                Next Lesson ▶
              </button>
            )}
            <button style={{ ...S.btn, borderColor: '#60a5fa', color: '#60a5fa' }}
              onClick={() => startLesson(lessonIdx)}>
              ↺ Retry
            </button>
            <button style={{ ...S.btn, borderColor: '#4a5568', color: '#94a3b8' }}
              onClick={() => setScreen('menu')}>
              Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  function renderGameOver() {
    return (
      <div style={S.screen}>
        <div style={S.reviewBox}>
          <span style={{ fontSize: 48 }}>💀</span>
          <h2 style={{ ...S.title, color: '#ef4444', fontSize: 24, marginBottom: 8 }}>Out of Lives!</h2>
          <div style={S.dlgBox} style={{ maxWidth: 500, margin: '0 auto 20px', cursor: 'default' }}>
            <div style={S.dlgAvatar}>🐸</div>
            <div style={S.dlgContent}>
              <div style={S.dlgWho}>Ribbit the Mentor</div>
              <div style={S.dlgText}>Fear not, brave coder! Every mistake is a lesson. Try again — thou art getting closer!</div>
            </div>
          </div>
          <div style={S.reviewBtns}>
            <button style={{ ...S.btn, borderColor: '#22c55e', color: '#22c55e' }}
              onClick={() => startLesson(lessonIdx)}>▶ Try Again</button>
            <button style={{ ...S.btn, borderColor: '#4a5568', color: '#94a3b8' }}
              onClick={() => setScreen('menu')}>Menu</button>
          </div>
        </div>
      </div>
    );
  }

  // ── Route screens ─────────────────────────────────────────────────────────
  if (screen === 'menu')     return renderMenu();
  if (screen === 'dialogue') return renderDialogue();
  if (screen === 'bubble')   return (
    <BubbleMode
      lesson={activeLessonData}
      lessonIdx={lessonIdx}
      allLessons={CC_LESSONS}
      onSelectLesson={idx => { setLessonIdx(idx); CC.lvIdx = idx; }}
      onBack={() => setScreen('menu')}
    />
  );
  if (screen === 'playing')  return renderPlaying();
  if (screen === 'review')   return renderReview();
  if (screen === 'gameover') return renderGameOver();
  return renderMenu();
}

// ─── Styles ────────────────────────────────────────────────────────────────────
const S = {
  screen: {
    position: 'fixed', inset: 0,
    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
    gap: 14, background: '#05070f',
    overflow: 'hidden', animation: 'fadeIn 0.35s ease',
  },
  eyebrow: {
    fontFamily: "'Cinzel',serif", fontSize: 10, letterSpacing: '0.5em',
    color: 'rgba(212,175,55,0.55)', textTransform: 'uppercase',
  },
  title: {
    fontFamily: "'Cinzel Decorative','Cinzel',serif", fontSize: 26,
    color: '#e8f0ff', letterSpacing: '0.12em', margin: 0,
    textShadow: '0 0 30px rgba(100,160,255,0.3)',
  },
  subtitle: {
    fontFamily: "'EB Garamond',serif", fontSize: 15, fontStyle: 'italic',
    color: 'rgba(180,200,230,0.5)', margin: 0,
  },
  modeToggle: {
    display: 'flex', gap: 12, alignItems: 'stretch', zIndex: 2,
  },
  modeCard: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
    padding: '14px 24px', borderRadius: 8, border: '1px solid',
    cursor: 'pointer', transition: 'all 0.2s ease', minWidth: 140,
    userSelect: 'none',
  },
  lessonGrid: {
    display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center',
    maxWidth: 760, padding: '0 16px',
  },
  lessonCard: {
    width: 130, padding: '14px 12px', borderRadius: 8, border: '1px solid',
    background: 'rgba(10,16,30,0.8)', display: 'flex', flexDirection: 'column',
    alignItems: 'center', gap: 5, transition: 'transform 0.15s, box-shadow 0.15s',
  },
  lessonNum: { fontFamily: "'Cinzel',serif", fontSize: 13, fontWeight: 700 },
  lessonTitle: { fontFamily: "'Cinzel',serif", fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', color: '#c8d8f0', textAlign: 'center', textTransform: 'uppercase' },
  lessonConcept: { fontFamily: "'EB Garamond',serif", fontSize: 12, fontStyle: 'italic', color: 'rgba(160,180,210,0.6)', textAlign: 'center' },
  lessonBadge: { fontSize: 9, fontFamily: "'Cinzel',serif", letterSpacing: '0.1em', padding: '2px 7px', borderRadius: 10, marginTop: 3 },
  backBtn: {
    fontFamily: "'Cinzel',serif", fontSize: 11, letterSpacing: '0.08em',
    background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.12)',
    color: 'rgba(200,216,240,0.5)', borderRadius: 4, padding: '7px 18px', cursor: 'pointer',
  },
  // ── Language bar ─────────────────────────────────────────────────────────
  langBar: {
    display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap',
    justifyContent: 'center',
    background: 'rgba(8,12,24,0.85)', border: '1px solid rgba(30,45,80,0.7)',
    borderRadius: 8, padding: '8px 14px',
    maxWidth: 680,
  },
  langBarCompact: {
    padding: '4px 10px', borderRadius: 5,
  },
  langBarLabel: {
    fontFamily: "'Cinzel',serif", fontSize: 9, letterSpacing: '0.2em',
    color: 'rgba(160,180,210,0.5)', textTransform: 'uppercase', marginRight: 4,
  },
  langBtn: {
    fontFamily: "'Fira Code',monospace", fontSize: 11,
    background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(60,80,120,0.5)',
    color: '#6b7a9a', borderRadius: 5, padding: '4px 10px',
    cursor: 'pointer', transition: 'all 0.15s', whiteSpace: 'nowrap',
  },
  langBtnActive: {
    background: 'rgba(96,165,250,0.15)', borderColor: '#60a5fa',
    color: '#93c5fd', boxShadow: '0 0 10px rgba(96,165,250,0.2)',
  },
  langNote: {
    fontFamily: "'EB Garamond',serif", fontSize: 11, fontStyle: 'italic',
    color: 'rgba(100,120,160,0.45)', marginLeft: 6,
  },
  playScreen: {
    position: 'fixed', inset: 0,
    display: 'flex', flexDirection: 'column',
    background: '#05070f', overflow: 'hidden',
    animation: 'fadeIn 0.3s ease',
  },
  gameGrid: {
    display: 'grid',
    gridTemplateColumns: '2fr 1fr',  // canvas : code panel
    gap: 12,
    flex: 1,
    minHeight: 0,
    padding: '8px 14px 10px',
    overflow: 'hidden',
  },
  gameLeft: {
    display: 'flex', flexDirection: 'column', gap: 8,
    minWidth: 0, overflow: 'hidden',
  },
  // ── Header ──────────────────────────────────────────────────────────────
  header: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '7px 14px',
    background: 'rgba(8,12,24,0.95)',
    borderBottom: '1px solid rgba(30,45,80,0.9)',
    flexShrink: 0,
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: 12 },
  headerRight: { display: 'flex', alignItems: 'center', gap: 12 },
  badge: { fontFamily: "'Cinzel',serif", fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', border: '1px solid', borderRadius: 4, padding: '2px 8px' },
  concept: { fontFamily: "'EB Garamond',serif", fontSize: 13, fontStyle: 'italic', color: 'rgba(160,180,210,0.6)' },
  stat: { fontFamily: "'Fira Code',monospace", fontSize: 13, color: '#c8d8f0' },
  exitBtn: {
    fontFamily: "'Fira Code',monospace", fontSize: 11,
    background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)',
    color: 'rgba(200,216,240,0.4)', borderRadius: 4, padding: '3px 8px',
    cursor: 'pointer', marginLeft: 6,
  },
  // ── Next hint bar ────────────────────────────────────────────────────────
  nextHintBar: {
    display: 'flex', alignItems: 'center', gap: 10,
    background: 'rgba(8,14,28,0.92)', border: '1px solid rgba(212,175,55,0.2)',
    borderRadius: 6, padding: '6px 14px', margin: '0 14px',
    flexShrink: 0,
  },
  nextHintLabel: {
    fontFamily: "'Cinzel',serif", fontSize: 9, letterSpacing: '0.18em',
    color: 'rgba(212,175,55,0.6)', textTransform: 'uppercase', flexShrink: 0,
  },
  nextHintCode: {
    fontFamily: "'Fira Code',monospace", fontSize: 12,
    background: 'rgba(5,10,20,0.8)', border: '1px solid',
    borderRadius: 4, padding: '3px 10px', flex: 1,
    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
  },
  // ── Canvas ──────────────────────────────────────────────────────────────
  canvasWrap: { position: 'relative' },  // kept for dialogue screen
  canvas: {
    display: 'block', borderRadius: 6,
    border: '1px solid rgba(30,45,80,0.8)',
    cursor: 'none',
    width: '100%',       // scales with container
    height: 'auto',
    maxWidth: CATCHER_W,
  },
  // ── Progress ─────────────────────────────────────────────────────────────
  progressRow: { display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' },
  progressLine: {
    width: 26, height: 26, borderRadius: 4, border: '1px solid',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontFamily: "'Fira Code',monospace", fontSize: 10, transition: 'all 0.25s',
    flexShrink: 0,
  },
  progressLabel: { fontFamily: "'Cinzel',serif", fontSize: 9, color: '#3d4f6a', letterSpacing: '0.1em', marginLeft: 4 },
  hint: {
    fontFamily: "'EB Garamond',serif", fontSize: 11, fontStyle: 'italic',
    color: 'rgba(100,120,160,0.5)',
  },
  // ── Live Code Builder Panel ───────────────────────────────────────────────
  codePanel: {
    display: 'flex', flexDirection: 'column',
    background: '#06090f',
    border: '1px solid rgba(30,45,80,0.9)',
    borderRadius: 8, overflow: 'hidden',
    minHeight: 0,
  },
  codePanelHeader: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    background: '#040710', borderBottom: '1px solid rgba(30,45,80,0.8)',
    padding: '8px 12px', flexShrink: 0,
  },
  codePanelTitle: {
    fontFamily: "'Cinzel',serif", fontSize: 11, fontWeight: 700,
    letterSpacing: '0.1em', color: 'rgba(160,180,210,0.7)', textTransform: 'uppercase',
  },
  codeArea: {
    flex: 1, minHeight: 0, overflowY: 'auto',
    background: '#04060b', padding: '10px 0',
  },
  codeContent: {
    margin: 0, padding: 0, fontFamily: "'Fira Code',monospace",
    fontSize: 12, lineHeight: 1.7,
  },
  codeLine: {
    display: 'flex', alignItems: 'baseline', gap: 0,
    padding: '1px 10px', borderLeft: '2px solid transparent',
    transition: 'background 0.3s, border-color 0.3s',
  },
  codeLineNum: {
    width: 28, flexShrink: 0, textAlign: 'right',
    color: '#2c3a50', fontSize: 10, paddingRight: 10,
    fontFamily: "'Fira Code',monospace", userSelect: 'none',
  },
  outputPreview: {
    background: '#02050a', borderTop: '1px solid #1a2233',
    padding: '8px 12px', flexShrink: 0,
  },
  outputPreviewLabel: {
    fontFamily: "'Fira Code',monospace", fontSize: 9,
    color: '#2d4a3e', letterSpacing: '0.2em', marginBottom: 4,
    textTransform: 'uppercase',
  },
  outputPreviewText: {
    fontFamily: "'Fira Code',monospace", fontSize: 12,
    color: '#86efac', margin: 0, whiteSpace: 'pre',
  },
  codePanelBtns: {
    display: 'flex', gap: 8, padding: '8px 10px',
    background: '#040710', borderTop: '1px solid rgba(30,45,80,0.8)',
    flexShrink: 0,
  },
  clearBtn: {
    flex: 1, fontFamily: "'Fira Code',monospace", fontSize: 11,
    background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)',
    color: '#6b7a9a', borderRadius: 4, padding: '6px 8px', cursor: 'pointer',
  },
  runBtn: {
    flex: 1, fontFamily: "'Cinzel',serif", fontSize: 10, fontWeight: 700,
    letterSpacing: '0.08em', background: 'rgba(255,255,255,0.03)',
    border: '2px solid', borderRadius: 4, padding: '6px 8px',
    cursor: 'pointer', transition: 'all 0.2s', textTransform: 'uppercase',
  },
  codePanelTip: {
    fontFamily: "'EB Garamond',serif", fontSize: 12, fontStyle: 'italic',
    color: 'rgba(160,180,210,0.45)', padding: '6px 10px',
    borderTop: '1px solid rgba(30,45,80,0.5)',
    flexShrink: 0, textAlign: 'center',
  },
  // ── Feedback toast ────────────────────────────────────────────────────────
  feedback: {
    position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
    fontFamily: "'Fira Code',monospace", fontSize: 13,
    padding: '9px 22px', borderRadius: 20, border: '1px solid',
    animation: 'fadeIn 0.15s ease', zIndex: 20, pointerEvents: 'none',
    whiteSpace: 'nowrap',
  },
  // Dialogue
  dlgBox: {
    display: 'flex', alignItems: 'flex-start', gap: 16,
    background: 'rgba(8,14,28,0.96)', border: '1px solid rgba(212,175,55,0.25)',
    borderRadius: 10, padding: '18px 22px', maxWidth: CATCHER_W, width: '100%',
    cursor: 'pointer', animation: 'fadeIn 0.2s ease',
  },
  dlgAvatar: { fontSize: 36, flexShrink: 0, marginTop: 2 },
  dlgContent: { flex: 1 },
  dlgWho: { fontFamily: "'Cinzel',serif", fontSize: 10, letterSpacing: '0.2em', color: 'rgba(212,175,55,0.8)', textTransform: 'uppercase', marginBottom: 6 },
  dlgText: { fontFamily: "'EB Garamond',serif", fontSize: 16, color: '#d6e2ff', lineHeight: 1.6 },
  dlgNext: { fontFamily: "'Cinzel',serif", fontSize: 9, color: 'rgba(180,200,230,0.4)', letterSpacing: '0.15em', marginTop: 10 },
  // Review
  reviewBox: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14,
    maxWidth: 680, width: '100%', padding: '0 16px',
    maxHeight: '100vh', overflowY: 'auto',
  },
  reviewScore: { display: 'flex', alignItems: 'baseline', gap: 8 },
  scoreBig: { fontFamily: "'Cinzel Decorative',serif", fontSize: 32, color: '#f5c518' },
  scoreLabel: { fontFamily: "'Cinzel',serif", fontSize: 12, color: 'rgba(212,175,55,0.6)', letterSpacing: '0.2em' },
  programBox: {
    background: 'rgba(5,8,15,0.95)', border: '1px solid rgba(30,45,80,0.9)',
    borderRadius: 8, padding: '14px 18px', width: '100%',
  },
  programLabel: { fontFamily: "'Cinzel',serif", fontSize: 9, color: 'rgba(212,175,55,0.6)', letterSpacing: '0.2em', marginBottom: 8, textTransform: 'uppercase' },
  programCode: { fontFamily: "'Fira Code',monospace", fontSize: 12, color: '#c8d8f0', lineHeight: 1.8, whiteSpace: 'pre', margin: 0 },
  outputBox: {
    background: '#02050a', border: '1px solid #1a2233',
    borderRadius: 6, padding: '10px 16px', width: '100%',
  },
  outputLabel: { fontFamily: "'Fira Code',monospace", fontSize: 9, color: '#2d4a3e', letterSpacing: '0.2em', marginBottom: 6, textTransform: 'uppercase' },
  outputText: { fontFamily: "'Fira Code',monospace", fontSize: 13, color: '#86efac', margin: 0, whiteSpace: 'pre' },
  explanationBox: {
    display: 'flex', alignItems: 'flex-start', gap: 12,
    background: 'rgba(212,175,55,0.05)', border: '1px solid rgba(212,175,55,0.15)',
    borderRadius: 8, padding: '12px 16px', width: '100%',
  },
  frogIcon: { fontSize: 24, flexShrink: 0 },
  explanationText: { fontFamily: "'EB Garamond',serif", fontSize: 15, color: '#c8d8f0', lineHeight: 1.7, margin: 0 },
  reviewBtns: { display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' },
  btn: {
    fontFamily: "'Cinzel',serif", fontSize: 11, fontWeight: 700, letterSpacing: '0.08em',
    padding: '9px 22px', borderRadius: 20, border: '2px solid', cursor: 'pointer',
    background: 'rgba(255,255,255,0.03)', transition: 'all 0.15s',
    textTransform: 'uppercase',
  },
};

// ─── Code Popper ──────────────────────────────────────────────────────────────
// Self-contained component: glowing code bubbles drift across a dark canvas.
// Click correct bubbles in order to build the program.
// Uses RAF for smooth animation — no React state inside the loop.

const BUBBLE_COLORS = [
  { glow: '#00c8f0', text: '#a0f0ff', border: '#00c8f0' },  // cyan
  { glow: '#a855f7', text: '#e0c0ff', border: '#c084fc' },  // purple
  { glow: '#22c55e', text: '#a0ffb0', border: '#4ade80' },  // green
  { glow: '#f59e0b', text: '#ffe080', border: '#fcd34d' },  // amber
  { glow: '#f472b6', text: '#ffd0e8', border: '#f9a8d4' },  // pink
];
const WRONG_COLOR = { glow: '#ef4444', text: '#fca5a5', border: '#f87171' };

function BubbleMode({ lesson, lessonIdx, allLessons, onSelectLesson, onBack }) {
  const canvasRef   = useRef(null);
  const stateRef    = useRef(null);
  const rafRef      = useRef(null);

  const [built,      setBuilt]      = useState([]);
  const [score,      setScore]      = useState(0);
  const [lives,      setLives]      = useState(3);
  const [combo,      setCombo]      = useState(0);
  const [feedback,   setFeedback]   = useState(null);
  const [won,        setWon]        = useState(false);
  const [showIntro,  setShowIntro]  = useState(true);   // objective overlay
  const [step,       setStep]       = useState(0);      // current step progress
  const [showLevels, setShowLevels] = useState(false);

  const feedbackTimerRef = useRef(null);
  const wonRef           = useRef(false);
  const nextNeededRef    = useRef(0);  // synced each click for RAF highlight

  // Defensive: always have valid lesson data
  const safeLesson  = lesson || (allLessons && allLessons[0]) || CC_LESSONS[0];
  const lines       = (safeLesson.lines       || []).filter(Boolean);
  const distractors = (safeLesson.distractors || []).slice(0, 4);
  const lessonColor = safeLesson.color || '#22c55e';

  // ── Dynamic bubble radius based on text length ────────────────────────────
  // Measures text on a scratch canvas to compute the exact needed radius.
  const offscreen = useRef(document.createElement('canvas'));

  function calcRadius(text) {
    const ctx2 = offscreen.current.getContext('2d');
    const fontSize = 12;
    ctx2.font = `600 ${fontSize}px 'Fira Code', monospace`;
    const textW = ctx2.measureText(text.trim()).width;
    // For multi-line split, estimate worst-case single line is ~60% of full text
    const effectiveW = text.length > 18 ? textW * 0.6 : textW;
    const needed = effectiveW / 2 + 26;
    return Math.max(44, Math.min(92, needed)); // clamp 44–92px (increased max for long lines)
  }

  // Show a sliding window: next 4 uncaught lines + up to 4 distractors = max ~8 on screen
  function buildPool(caughtCount) {
    const pool = [];
    const WINDOW = 4;  // how many upcoming correct lines to show at once
    lines.forEach((text, idx) => {
      if (idx < caughtCount) return;            // already caught
      if (idx >= caughtCount + WINDOW) return;  // not in window yet
      const col = BUBBLE_COLORS[idx % BUBBLE_COLORS.length];
      pool.push({ text, correctIdx: idx, isDistractor: false, col });
    });
    // Pick up to 4 distractors randomly each refresh to keep it fresh
    const shuffled = [...distractors].sort(() => Math.random() - 0.5).slice(0, 4);
    shuffled.forEach(text => {
      pool.push({ text, correctIdx: -1, isDistractor: true, col: WRONG_COLOR });
    });
    return pool;
  }

  // Place bubble avoiding overlap with existing bubbles
  function placeBubble(W, H, r, existing) {
    const PAD = 16;
    let bestX = r + PAD + Math.random() * (W - r * 2 - PAD * 2);
    let bestY = r + PAD + Math.random() * (H - r * 2 - PAD * 2);
    for (let attempt = 0; attempt < 24; attempt++) {
      const cx = r + PAD + Math.random() * (W - r * 2 - PAD * 2);
      const cy = r + PAD + Math.random() * (H - r * 2 - PAD * 2);
      const minDist = existing.reduce((d, b) => {
        const dist = Math.hypot(cx - b.x, cy - b.y) - b.r - r;
        return Math.min(d, dist);
      }, Infinity);
      if (minDist >= 10) { bestX = cx; bestY = cy; break; }
    }
    return [bestX, bestY];
  }

  function makeBubble(W, H, poolItem, existing) {
    const r = calcRadius(poolItem.text);
    const [x, y] = placeBubble(W, H, r, existing);
    return {
      x, y, r,
      vx: (Math.random() - 0.5) * 26,
      vy: (Math.random() - 0.5) * 20,
      phase: Math.random() * Math.PI * 2,
      ...poolItem,
      alive: true,
      popT: 0,
    };
  }

  function initBubbles(W, H, caughtCount) {
    if (!W || !H) return [];
    const pool    = buildPool(caughtCount);
    const bubbles = [];
    // Hard cap: max 8 bubbles on screen at once to avoid clutter
    const capped = pool.slice(0, 8);
    capped.forEach(p => bubbles.push(makeBubble(W, H, p, bubbles)));
    return bubbles;
  }

  // Init game state
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const W = canvas.width, H = canvas.height;

    stateRef.current = {
      bubbles: initBubbles(W, H, 0),
      caught: [],
      particles: [],    // pop burst particles
      score: 0, lives: 3, combo: 0,
      flashColor: '', flashAlpha: 0,
      shakeT: 0,        // wrong-click shake timer
      W, H,
    };
    wonRef.current    = false;
    nextNeededRef.current = 0;
    setStep(0);
    setShowIntro(true); // show objective every new level
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonIdx]);

  // RAF loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let last = performance.now();

    function tick(now) {
      if (!stateRef.current) { rafRef.current = requestAnimationFrame(tick); return; }
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const s = stateRef.current;
      const { W, H } = s;

      // Move bubbles — gentler drift
      s.bubbles.forEach(b => {
        if (!b.alive) { if (b.popT > 0) b.popT = Math.max(0, b.popT - dt * 2.5); return; }
        b.phase += dt * 0.5;
        b.x += b.vx * dt + Math.sin(b.phase * 0.6) * 14 * dt;
        b.y += b.vy * dt + Math.cos(b.phase * 0.45) * 10 * dt;
        if (b.x - b.r < 0)   { b.x = b.r;     b.vx =  Math.abs(b.vx) * 0.9; }
        if (b.x + b.r > W)   { b.x = W - b.r; b.vx = -Math.abs(b.vx) * 0.9; }
        if (b.y - b.r < 0)   { b.y = b.r;     b.vy =  Math.abs(b.vy) * 0.9; }
        if (b.y + b.r > H)   { b.y = H - b.r; b.vy = -Math.abs(b.vy) * 0.9; }
      });

      // Update pop particles
      if (!s.particles) s.particles = [];
      s.particles = s.particles.filter(p => {
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vy += 60 * dt;
        p.life -= dt * 1.8;
        return p.life > 0;
      });

      // Flash + shake decay
      if (s.flashAlpha > 0) s.flashAlpha = Math.max(0, s.flashAlpha - dt * 3);
      if (s.shakeT > 0)     s.shakeT    = Math.max(0, s.shakeT - dt * 4);

      // Draw — apply screen shake offset on wrong click
      const shakeX = s.shakeT > 0 ? Math.sin(now * 0.08) * s.shakeT * 8 : 0;
      const shakeY = s.shakeT > 0 ? Math.cos(now * 0.06) * s.shakeT * 5 : 0;

      ctx.clearRect(0, 0, W, H);

      // Background gradient
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#040810');
      bg.addColorStop(1, '#08122a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle grid
      ctx.strokeStyle = 'rgba(30,50,90,0.22)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < W; gx += 80) { ctx.beginPath(); ctx.moveTo(gx,0); ctx.lineTo(gx,H); ctx.stroke(); }
      for (let gy = 0; gy < H; gy += 80) { ctx.beginPath(); ctx.moveTo(0,gy); ctx.lineTo(W,gy); ctx.stroke(); }

      ctx.save();
      ctx.translate(shakeX, shakeY);

      // Which bubble is the "next needed" one — highlight it specially
      const nextIdx = nextNeededRef.current;

      // Draw bubbles
      s.bubbles.forEach(b => {
        // Pop animation: scale up then fade
        const popProgress = 1 - b.popT; // 0=just popped, 1=fully gone
        const alpha = b.alive ? 1 : Math.max(0, b.popT);
        const scale = b.alive ? 1 : (1 + popProgress * 0.5);
        if (alpha <= 0) return;

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.scale(scale, scale);
        ctx.globalAlpha = alpha;

        const pulse = b.alive ? (Math.sin(b.phase * 2) * 0.18 + 0.82) : 1;

        // Is this the NEXT needed bubble? Draw extra highlight ring
        const isNext = b.alive && !b.isDistractor && b.correctIdx === nextIdx;

        if (isNext) {
          // Pulsing outer ring to guide player
          const ringPulse = Math.sin(now * 0.005) * 0.5 + 0.5;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth   = 2.5;
          ctx.globalAlpha = alpha * (0.4 + ringPulse * 0.5);
          ctx.shadowColor = '#ffffff';
          ctx.shadowBlur  = 18;
          ctx.beginPath(); ctx.arc(0, 0, b.r + 6, 0, Math.PI * 2); ctx.stroke();
          ctx.shadowBlur  = 0;
          ctx.globalAlpha = alpha;
        }

        // Outer glow — brighter for next bubble
        ctx.shadowColor = b.col.glow;
        ctx.shadowBlur  = isNext ? 32 : (22 * pulse);

        // Bubble fill
        const grad = ctx.createRadialGradient(-b.r*0.3, -b.r*0.3, 0, 0, 0, b.r);
        grad.addColorStop(0, b.col.glow + (isNext ? '40' : '28'));
        grad.addColorStop(0.6, b.col.glow + '12');
        grad.addColorStop(1, b.col.glow + '05');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();

        // Border ring
        ctx.strokeStyle = b.col.border;
        ctx.lineWidth   = b.alive ? (isNext ? 3 : 2 + pulse) : 3;
        ctx.shadowBlur  = 14 * pulse;
        ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.stroke();
        ctx.shadowBlur = 0;

        // Specular highlight
        ctx.fillStyle = 'rgba(255,255,255,0.13)';
        ctx.beginPath(); ctx.arc(-b.r * 0.28, -b.r * 0.32, b.r * 0.26, 0, Math.PI * 2); ctx.fill();

        // ── Text: multi-line support, no truncation ────────────────────────
        if (b.alive) {
          const txt     = b.text.trim();
          const innerR  = b.r - 14;  // 14px padding each side
          const maxW    = innerR * 1.85;

          // Try single line first (most common)
          let fontSize = 12;
          ctx.font = `600 ${fontSize}px 'Fira Code', monospace`;
          const singleW = ctx.measureText(txt).width;

          if (singleW <= maxW) {
            // Fits on one line — render centred
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillStyle = b.col.text;
            ctx.shadowColor = b.col.glow; ctx.shadowBlur = 5;
            ctx.fillText(txt, 0, 0);
          } else {
            // Split at natural break (space or dot) into two lines
            let line1 = txt, line2 = '';
            const mid = Math.floor(txt.length / 2);
            // Find a split point near the middle
            let splitAt = -1;
            for (let d = 0; d < 15; d++) {
              if (mid - d >= 0 && (txt[mid-d] === ' ' || txt[mid-d] === '.')) { splitAt = mid - d; break; }
              if (mid + d < txt.length && (txt[mid+d] === ' ' || txt[mid+d] === '.')) { splitAt = mid + d + 1; break; }
            }
            if (splitAt > 0) {
              line1 = txt.slice(0, splitAt).trimEnd();
              line2 = txt.slice(splitAt).trimStart();
            } else {
              // Hard split at midpoint
              line1 = txt.slice(0, mid);
              line2 = txt.slice(mid);
            }
            // Scale font until both lines fit
            while ((ctx.measureText(line1).width > maxW || ctx.measureText(line2).width > maxW) && fontSize > 7) {
              fontSize -= 0.5;
              ctx.font = `600 ${fontSize}px 'Fira Code', monospace`;
            }
            const lineH = fontSize * 1.35;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillStyle = b.col.text;
            ctx.shadowColor = b.col.glow; ctx.shadowBlur = 5;
            ctx.fillText(line1, 0, -lineH / 2);
            ctx.fillText(line2, 0,  lineH / 2);
          }
          ctx.shadowBlur = 0;

          // ✕ badge on distractors
          if (b.isDistractor) {
            ctx.font      = `bold ${Math.max(8, b.r * 0.22)}px sans-serif`;
            ctx.fillStyle = '#f87171';
            ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 5;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('✕', b.r * 0.62, -b.r * 0.62);
            ctx.shadowBlur = 0;
          }
        }

        ctx.restore();
        ctx.globalAlpha = 1;
      });

      // Draw pop particles (drawn OVER bubbles)
      (s.particles || []).forEach(p => {
        ctx.globalAlpha = Math.max(0, p.life * 0.9);
        ctx.fillStyle   = p.color;
        ctx.shadowColor = p.color; ctx.shadowBlur = 5;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;

      ctx.restore(); // end shake

      // Screen flash
      if (s.flashAlpha > 0) {
        ctx.fillStyle   = s.flashColor;
        ctx.globalAlpha = s.flashAlpha;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;
      }

      rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [lessonIdx]);

  // Click handler — hit test bubbles
  const handleCanvasClick = useCallback((e) => {
    if (!stateRef.current || wonRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect  = canvas.getBoundingClientRect();
    const mx    = (e.clientX - rect.left) * (canvas.width  / rect.width);
    const my    = (e.clientY - rect.top)  * (canvas.height / rect.height);
    const s     = stateRef.current;

    // Find topmost alive bubble that contains the click
    const hit = [...s.bubbles].reverse().find(b =>
      b.alive && Math.hypot(mx - b.x, my - b.y) <= b.r
    );
    if (!hit) return;

    const nextNeeded = lines.findIndex((_, i) => !s.caught.includes(i));

    if (!hit.isDistractor && hit.correctIdx === nextNeeded) {
      // ── Correct pop ──
      hit.alive = false; hit.popT = 1;
      s.caught  = [...s.caught, hit.correctIdx];
      s.combo++;
      const bonus = s.combo >= 3 ? s.combo * 60 : 100;
      s.score += bonus;
      s.flashColor = '#22c55e'; s.flashAlpha = 0.12;

      // Pop particle burst from bubble centre
      if (!s.particles) s.particles = [];
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 80 + Math.random() * 140;
        s.particles.push({
          x: hit.x, y: hit.y,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
          r: 2 + Math.random() * 3,
          life: 0.7 + Math.random() * 0.4,
          color: hit.col.glow,
        });
      }

      // Advance step counter + update nextNeededRef
      const newCaught = s.caught.length;
      nextNeededRef.current = lines.findIndex((_, i) => !s.caught.includes(i));
      setStep(newCaught);

      setBuilt(prev => [...prev, hit.text]);
      setScore(s.score); setCombo(s.combo);
      showFeedback(s.combo >= 3 ? `🔥 x${s.combo}! +${bonus}` : `✓ +${bonus}`, true);

      if (newCaught >= lines.length) {
        wonRef.current = true;
        setWon(true);
        return;
      }
      // Refresh bubble pool with next set after pop animation
      const W = s.W, H = s.H;
      setTimeout(() => {
        if (!stateRef.current) return;
        stateRef.current.bubbles = initBubbles(W, H, stateRef.current.caught.length);
        nextNeededRef.current = stateRef.current.caught.length;
      }, 600);

    } else {
      // ── Wrong click — shake + red flash + particle burst ──
      s.lives = Math.max(0, s.lives - 1);
      s.combo = 0;
      s.shakeT = 0.35;  // trigger screen shake
      s.flashColor = '#ef4444'; s.flashAlpha = 0.28;
      // 6 red fragments spray out from the bubble
      if (!s.particles) s.particles = [];
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * Math.PI * 2;
        s.particles.push({ x: hit.x, y: hit.y, vx: Math.cos(a)*55, vy: Math.sin(a)*55-15, r: 2, life: 0.45, color: '#ef4444' });
      }
      setLives(s.lives); setCombo(0);
      const msg = hit.isDistractor
        ? '🐸 That line does not belong here!'
        : '⚠ Right line, wrong order!';
      showFeedback(msg, false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonIdx, lines]);

  function showFeedback(text, good) {
    setFeedback({ text, good });
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => setFeedback(null), 2000);
  }

  function handleRestart() {
    if (!stateRef.current || !canvasRef.current) return;
    const { W, H } = stateRef.current;
    stateRef.current.bubbles    = initBubbles(W, H, 0);
    stateRef.current.caught     = [];
    stateRef.current.particles  = [];
    stateRef.current.score      = 0;
    stateRef.current.lives      = 3;
    stateRef.current.combo      = 0;
    stateRef.current.flashAlpha = 0;
    stateRef.current.shakeT     = 0;
    wonRef.current        = false;
    nextNeededRef.current = 0;
    setBuilt([]); setScore(0); setLives(3); setCombo(0); setStep(0);
    setFeedback(null); setWon(false); setShowIntro(true);
  }

  return (
    <div style={BS.screen}>
      {/* ── OBJECTIVE INTRO OVERLAY ── shown once per level ── */}
      {showIntro && !showLevels && (
        <div style={BS.introOverlay}>
          <div style={BS.introBox}>
            <div style={{ fontSize: 36, marginBottom: 8 }}>🫧</div>
            <div style={BS.introTitle}>OBJECTIVE</div>
            <p style={BS.introBody}>
              Pop the correct code bubbles <strong>in order</strong> to build the program.
            </p>
            <p style={{ ...BS.introBody, marginTop: 4, color: '#fca5a5' }}>
              Avoid <strong style={{ color: '#f87171' }}>red ✕ bubbles</strong> — those are wrong lines!
            </p>
            <div style={{ marginTop: 10, padding: '8px 14px', background: 'rgba(96,165,250,0.1)', border: '1px solid rgba(96,165,250,0.3)', borderRadius: 6, fontFamily: "'Fira Code',monospace", fontSize: 12, color: '#93c5fd' }}>
              🎯 Build: <em style={{ color: '#c8d8f0' }}>{safeLesson.title}</em> — {lines.length} lines to catch
            </div>
            <div style={{ fontFamily: "'EB Garamond',serif", fontSize: 13, fontStyle: 'italic', color: 'rgba(160,180,210,0.55)', marginTop: 10 }}>
              💡 The pulsing bubble is always your next target
            </div>
            <button
              style={{ ...BS.btn, borderColor: lessonColor, color: lessonColor, marginTop: 16, padding: '10px 36px', fontSize: 13, boxShadow: `0 0 18px ${lessonColor}44` }}
              onClick={() => setShowIntro(false)}
            >
              🫧 Start Popping!
            </button>
          </div>
        </div>
      )}
      {showLevels && allLessons && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(2,4,10,0.92)', zIndex: 50, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 }}>
          <div style={{ fontFamily: "'Cinzel',serif", fontSize: 18, color: '#e8f0ff', letterSpacing: '0.12em' }}>SELECT LEVEL</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 120px)', gap: 10, maxHeight: 'calc(100vh - 140px)', overflowY: 'auto', padding: '4px 2px' }}>
            {allLessons.map((ls, i) => {
              const isActive = i === lessonIdx;
              return (
                <div
                  key={ls.id}
                  style={{
                    padding: '10px 8px', borderRadius: 8,
                    border: `1px solid ${isActive ? ls.color : ls.color + '50'}`,
                    background: isActive ? ls.color + '18' : 'rgba(10,16,30,0.8)',
                    cursor: 'pointer', textAlign: 'center',
                    boxShadow: isActive ? `0 0 14px ${ls.color}44` : 'none',
                    transition: 'all 0.15s',
                  }}
                  onClick={() => {
                    if (onSelectLesson) onSelectLesson(i);
                    setShowLevels(false);
                    handleRestart();
                  }}
                >
                  <div style={{ fontFamily: "'Cinzel',serif", fontSize: 11, fontWeight: 700, color: ls.color, letterSpacing: '0.1em' }}>L{ls.id}</div>
                  <div style={{ fontFamily: "'Cinzel',serif", fontSize: 9, color: '#c8d8f0', letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: 2 }}>{ls.title}</div>
                  <div style={{ fontFamily: "'EB Garamond',serif", fontSize: 11, fontStyle: 'italic', color: 'rgba(160,180,210,0.55)', marginTop: 2 }}>{ls.concept}</div>
                </div>
              );
            })}
          </div>
          <button
            style={{ fontFamily: "'Cinzel',serif", fontSize: 11, color: 'rgba(200,216,240,0.5)', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 4, padding: '6px 18px', cursor: 'pointer' }}
            onClick={() => setShowLevels(false)}
          >
            ✕ Cancel
          </button>
        </div>
      )}

      {/* Header */}
      <div style={BS.header}>
        <button style={BS.backBtn} onClick={onBack}>◀ Back</button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontFamily: "'Cinzel',serif", fontSize: 11, fontWeight: 700, color: '#93c5fd', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
            🫧 Code Popper
          </span>
          {/* Level badge — click to switch level */}
          <button
            onClick={() => setShowLevels(true)}
            title="Switch level"
            style={{
              fontFamily: "'Cinzel',serif", fontSize: 9, fontWeight: 700,
              color: lessonColor, background: lessonColor + '18',
              border: `1px solid ${lessonColor}60`, borderRadius: 4,
              padding: '3px 8px', cursor: 'pointer', letterSpacing: '0.1em',
              whiteSpace: 'nowrap',
            }}
          >
            L{(safeLesson.id || lessonIdx + 1)}: {safeLesson.title} ▾
          </button>
          <span style={{ fontFamily: "'EB Garamond',serif", fontSize: 12, fontStyle: 'italic', color: 'rgba(160,180,210,0.5)' }}>
            {safeLesson.concept}
          </span>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 16, alignItems: 'center' }}>
          <span style={BS.stat}>{'❤'.repeat(lives)}{'🖤'.repeat(Math.max(0,3-lives))}</span>
          <span style={BS.stat}>⭐ {score}</span>
          {combo >= 2 && <span style={{ ...BS.stat, color: '#f59e0b' }}>🔥 x{combo}</span>}
        </div>
      </div>

      {/* 2-col layout: canvas + code panel */}
      <div style={BS.body}>

        {/* LEFT: bubble canvas */}
        <div style={BS.canvasCol}>
          {/* Step progress bar */}
          <div style={BS.stepBar}>
            <span style={BS.stepLabel}>✓ {step} / {lines.length}</span>
            <div style={BS.stepTrack}>
              <div style={{ ...BS.stepFill, width: `${lines.length ? (step / lines.length) * 100 : 0}%`, background: lessonColor }} />
            </div>
            <span style={{ ...BS.stepLabel, color: 'rgba(160,180,210,0.4)' }}>
              {step < lines.length ? `Pop line ${step + 1} next` : '🎉 All caught!'}
            </span>
          </div>

          <canvas
            ref={canvasRef}
            width={760}
            height={500}
            style={BS.canvas}
            onClick={handleCanvasClick}
          />
          <div style={BS.hint}>Click the correct code bubbles in order — avoid the ✕ ones! The pulsing bubble is your next target.</div>
        </div>

        {/* RIGHT: program builder */}
        <div style={BS.panel}>
          <div style={BS.panelHdr}>
            <span style={BS.panelTitle}>⌨ Program Builder</span>
            <span style={{ fontFamily: "'Fira Code',monospace", fontSize: 10, color: '#3d4f6a' }}>
              {built.length}/{lines.length}
            </span>
          </div>

          <div style={BS.panelBody}>
            {built.map((line, i) => (
              <div key={i} style={{
                ...BS.codeLine,
                background: i === built.length - 1 ? `${lessonColor}18` : 'transparent',
                borderLeft: i === built.length - 1 ? `2px solid ${lessonColor}` : '2px solid transparent',
              }}>
                <span style={BS.lineNum}>{i + 1}</span>
                <span style={{ color: line.includes('"') ? '#86efac' : line.includes('{') || line.includes('}') ? '#f59e0b' : /^(public|static|void|int|String|for|while|if)/.test(line.trim()) ? '#c084fc' : '#c8d8f0' }}>
                  {line}
                </span>
              </div>
            ))}
            {built.length < lines.length && (
              <div style={{ ...BS.codeLine, opacity: 0.3 }}>
                <span style={BS.lineNum}>{built.length + 1}</span>
                <span style={{ color: lessonColor }}>█</span>
              </div>
            )}
          </div>

          {won && (
            <div style={BS.winBox}>
              <div style={{ fontSize: 28 }}>🎉</div>
              <div style={{ fontFamily: "'Cinzel',serif", fontSize: 13, color: '#f5c518', letterSpacing: '0.1em' }}>Program Built!</div>
              <pre style={{ fontFamily: "'Fira Code',monospace", fontSize: 11, color: '#86efac', margin: 0, whiteSpace: 'pre' }}>
                {'▶ ' + safeLesson.output}
              </pre>
              <div style={{ fontFamily: "'EB Garamond',serif", fontSize: 13, color: '#c8d8f0', fontStyle: 'italic', lineHeight: 1.6 }}>
                {safeLesson.explanation}
              </div>
            </div>
          )}

          <div style={BS.panelFoot}>
            <button style={BS.clearBtn} onClick={() => { setBuilt([]); if (stateRef.current) stateRef.current.caught = []; }}>
              ✕ Clear
            </button>
            <button
              style={{ ...BS.runBtn, borderColor: lessonColor, color: lessonColor, opacity: won ? 1 : 0.4, boxShadow: won ? `0 0 14px ${lessonColor}55` : 'none' }}
              disabled={!won}
            >
              ▶ Run
            </button>
          </div>
          <div style={BS.panelTip}>
            🐸 {won ? 'Excellent! Thou hast assembled a working spell!' : built.length === 0 ? 'Click the first bubble to begin!' : `${lines.length - built.length} more bubble${lines.length - built.length > 1 ? 's' : ''} to catch!`}
          </div>
          {!won && (
            <button style={{ ...BS.restartBtn }} onClick={handleRestart}>↺ Restart</button>
          )}
          {won && (
            <div style={{ display: 'flex', gap: 8 }}>
              <button style={{ ...BS.btn, borderColor: lessonColor, color: lessonColor, flex: 1 }} onClick={handleRestart}>↺ Play Again</button>
              <button style={{ ...BS.btn, borderColor: '#4a5568', color: '#94a3b8', flex: 1 }} onClick={onBack}>Menu</button>
            </div>
          )}
        </div>
      </div>

      {/* Feedback toast */}
      {feedback && (
        <div style={{
          position: 'fixed', bottom: 28, left: '50%', transform: 'translateX(-50%)',
          fontFamily: "'Fira Code',monospace", fontSize: 13,
          padding: '9px 22px', borderRadius: 20, border: '1px solid',
          background: feedback.good ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
          borderColor: feedback.good ? '#22c55e' : '#ef4444',
          color: feedback.good ? '#86efac' : '#fca5a5',
          pointerEvents: 'none', zIndex: 30, whiteSpace: 'nowrap',
          animation: 'fadeIn 0.15s ease',
        }}>
          {feedback.text}
        </div>
      )}
    </div>
  );
}

// ─── Code Popper styles ───────────────────────────────────────────────────────
const BS = {
  screen: { position: 'fixed', inset: 0, display: 'flex', flexDirection: 'column', background: '#040810', overflow: 'hidden', animation: 'fadeIn 0.3s ease' },
  header: { display: 'flex', alignItems: 'center', gap: 14, padding: '8px 16px', background: 'rgba(5,10,24,0.95)', borderBottom: '1px solid rgba(30,50,90,0.8)', flexShrink: 0 },
  backBtn: { fontFamily: "'Cinzel',serif", fontSize: 10, letterSpacing: '0.1em', color: 'rgba(200,216,240,0.5)', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 4, padding: '5px 12px', cursor: 'pointer' },
  stat: { fontFamily: "'Fira Code',monospace", fontSize: 13, color: '#c8d8f0' },
  body: { display: 'grid', gridTemplateColumns: '1fr 300px', gap: 10, flex: 1, minHeight: 0, padding: '10px 14px 12px', overflow: 'hidden' },
  canvasCol: { display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 },
  canvas: { display: 'block', width: '100%', height: 'auto', borderRadius: 8, border: '1px solid rgba(30,50,90,0.8)', cursor: 'crosshair', maxHeight: 500 },
  hint: { fontFamily: "'EB Garamond',serif", fontSize: 11, fontStyle: 'italic', color: 'rgba(100,130,180,0.45)', textAlign: 'center' },
  // Step progress bar
  stepBar: { display: 'flex', alignItems: 'center', gap: 8, padding: '4px 2px', flexShrink: 0 },
  stepLabel: { fontFamily: "'Cinzel',serif", fontSize: 9, letterSpacing: '0.1em', color: 'rgba(160,180,210,0.55)', whiteSpace: 'nowrap', textTransform: 'uppercase' },
  stepTrack: { flex: 1, height: 5, background: 'rgba(30,50,90,0.6)', borderRadius: 3, overflow: 'hidden' },
  stepFill: { height: '100%', borderRadius: 3, transition: 'width 0.4s ease' },
  // Objective intro overlay
  introOverlay: { position: 'fixed', inset: 0, background: 'rgba(2,5,16,0.92)', zIndex: 60, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  introBox: { background: 'rgba(8,14,32,0.98)', border: '1px solid rgba(96,165,250,0.25)', borderRadius: 12, padding: '32px 36px', maxWidth: 460, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 6 },
  introTitle: { fontFamily: "'Cinzel Decorative','Cinzel',serif", fontSize: 18, color: '#e8f0ff', letterSpacing: '0.15em', marginBottom: 4 },
  introBody: { fontFamily: "'EB Garamond',serif", fontSize: 15, color: 'rgba(200,220,240,0.8)', lineHeight: 1.6, margin: 0 },
  panel: { display: 'flex', flexDirection: 'column', background: '#06080f', border: '1px solid rgba(30,50,90,0.9)', borderRadius: 8, overflow: 'hidden' },
  panelHdr: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#040710', borderBottom: '1px solid rgba(30,50,90,0.8)', padding: '8px 12px', flexShrink: 0 },
  panelTitle: { fontFamily: "'Cinzel',serif", fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', color: 'rgba(160,180,210,0.7)', textTransform: 'uppercase' },
  panelBody: { flex: 1, minHeight: 0, overflowY: 'auto', background: '#04060b', padding: '8px 0' },
  codeLine: { display: 'flex', alignItems: 'baseline', padding: '2px 10px', borderLeft: '2px solid transparent', transition: 'all 0.25s' },
  lineNum: { width: 24, flexShrink: 0, textAlign: 'right', paddingRight: 8, fontFamily: "'Fira Code',monospace", fontSize: 10, color: '#2c3a50', userSelect: 'none' },
  winBox: { background: 'rgba(212,175,55,0.06)', borderTop: '1px solid rgba(212,175,55,0.15)', borderBottom: '1px solid rgba(212,175,55,0.15)', padding: '12px 12px', display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 },
  panelFoot: { display: 'flex', gap: 6, padding: '8px 10px', background: '#040710', borderTop: '1px solid rgba(30,50,90,0.8)', flexShrink: 0 },
  clearBtn: { flex: 1, fontFamily: "'Fira Code',monospace", fontSize: 11, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: '#6b7a9a', borderRadius: 4, padding: '6px 8px', cursor: 'pointer' },
  runBtn: { flex: 1, fontFamily: "'Cinzel',serif", fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', background: 'rgba(255,255,255,0.03)', border: '2px solid', borderRadius: 4, padding: '6px 8px', cursor: 'pointer', transition: 'all 0.2s', textTransform: 'uppercase' },
  panelTip: { fontFamily: "'EB Garamond',serif", fontSize: 12, fontStyle: 'italic', color: 'rgba(160,180,210,0.4)', padding: '6px 10px', borderTop: '1px solid rgba(30,50,90,0.5)', flexShrink: 0, textAlign: 'center' },
  restartBtn: { margin: '4px 10px 8px', fontFamily: "'Cinzel',serif", fontSize: 10, letterSpacing: '0.08em', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(200,216,240,0.45)', borderRadius: 4, padding: '6px', cursor: 'pointer', width: 'calc(100% - 20px)' },
  btn: { fontFamily: "'Cinzel',serif", fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', padding: '8px 14px', borderRadius: 4, border: '2px solid', cursor: 'pointer', background: 'rgba(255,255,255,0.03)', transition: 'all 0.15s', textTransform: 'uppercase', margin: '0 10px 8px' },
};
