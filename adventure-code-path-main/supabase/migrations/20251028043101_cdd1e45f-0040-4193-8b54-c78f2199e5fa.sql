-- Delete all existing missions
DELETE FROM user_progress;
DELETE FROM missions;

-- Insert 20 Python missions covering various topics
INSERT INTO missions (chapter, title, description, story_text, hint, starter_code, solution_code, difficulty, xp_reward, order_index) VALUES

-- Python Basics (5 missions)
('Python Basics', 'First Print Quest', 'Learn to print output in Python', 'Welcome, brave coder! Your first quest is to make the ancient console speak. Use the print() function to display "Hello, Python!"', 'Use print() with text in quotes', '# Print your message here\n', 'print("Hello, Python!")', 1, 100, 1),

('Python Basics', 'Variable Adventure', 'Store data in variables', 'You found a magical chest! Store the treasure "Golden Sword" in a variable called weapon.', 'Use variable_name = value', '# Create your variable here\n', 'weapon = "Golden Sword"', 1, 100, 2),

('Python Basics', 'Number Magic', 'Perform arithmetic operations', 'Calculate your total attack power! Your sword deals 15 damage and your spell deals 25 damage.', 'Use + to add numbers', '# Calculate total damage\nsword_damage = 15\nspell_damage = 25\n', 'sword_damage = 15\nspell_damage = 25\ntotal_damage = sword_damage + spell_damage\nprint(total_damage)', 1, 150, 3),

('Python Basics', 'String Concatenation', 'Combine strings together', 'The village elder wants a greeting. Combine "Welcome" and "Hero" with a space between them.', 'Use + to join strings', '# Combine the strings\npart1 = "Welcome"\npart2 = "Hero"\n', 'part1 = "Welcome"\npart2 = "Hero"\ngreeting = part1 + " " + part2\nprint(greeting)', 1, 150, 4),

('Python Basics', 'Input Quest', 'Get user input', 'Ask the user for their hero name using input() and store it in a variable.', 'Use input("prompt text")', '# Get the hero name\n', 'hero_name = input("Enter your hero name: ")\nprint(f"Welcome, {hero_name}!")', 2, 200, 5),

-- Control Flow (4 missions)
('Control Flow', 'If Statement Challenge', 'Make decisions with if', 'Check if a hero level is greater than 5 to unlock a special ability.', 'if condition:\n    # indented code', 'level = 7\n# Write your if statement\n', 'level = 7\nif level > 5:\n    print("Special ability unlocked!")', 2, 200, 1),

('Control Flow', 'The Else Path', 'Handle alternative cases', 'A door opens if you have a key (has_key = True), otherwise it stays locked.', 'Use if-else structure', 'has_key = False\n# Write if-else\n', 'has_key = False\nif has_key:\n    print("Door opens")\nelse:\n    print("Door locked")', 2, 200, 2),

('Control Flow', 'For Loop Adventure', 'Iterate with for loops', 'Count your steps from 1 to 5 using a for loop with range().', 'for i in range(start, end):', '# Create your for loop\n', 'for i in range(1, 6):\n    print(i)', 2, 250, 3),

('Control Flow', 'While Loop Quest', 'Use while loops', 'Keep collecting coins while you have less than 10. Start with 0 and add 2 each time.', 'while condition:\n    # code', 'coins = 0\n# Write your while loop\n', 'coins = 0\nwhile coins < 10:\n    coins += 2\n    print(coins)', 2, 250, 4),

-- Lists & Data Structures (4 missions)
('Data Structures', 'List Creation', 'Create and use lists', 'Create a list of three weapons: "sword", "bow", and "staff", then print the first weapon.', 'Use square brackets []', '# Create your list\n', 'weapons = ["sword", "bow", "staff"]\nprint(weapons[0])', 2, 250, 1),

('Data Structures', 'List Methods', 'Modify lists', 'Add "shield" to your inventory list using the append() method.', 'list.append(item)', 'inventory = ["potion", "map"]\n# Add shield\n', 'inventory = ["potion", "map"]\ninventory.append("shield")\nprint(inventory)', 2, 300, 2),

('Data Structures', 'Dictionary Quest', 'Work with dictionaries', 'Create a hero dictionary with "name" and "level" keys.', 'Use curly braces {key: value}', '# Create hero dictionary\n', 'hero = {\n    "name": "Warrior",\n    "level": 5\n}\nprint(hero)', 2, 300, 3),

('Data Structures', 'Dictionary Access', 'Access dictionary values', 'Get the health value from a character dictionary and print it.', 'Use dict[key] or dict.get(key)', 'character = {"health": 100, "mana": 50}\n# Access health\n', 'character = {"health": 100, "mana": 50}\nhealth = character["health"]\nprint(health)', 2, 300, 4),

-- Functions (3 missions)
('Functions', 'Function Forge', 'Create your first function', 'Create a function called greet() that returns "Welcome adventurer!".', 'def function_name():\n    return value', '# Create your function\n', 'def greet():\n    return "Welcome adventurer!"\n\nprint(greet())', 2, 350, 1),

('Functions', 'Parameters Power', 'Use function parameters', 'Create a multiply function that takes two numbers and returns their product.', 'def name(param1, param2):', '# Create multiply function\n', 'def multiply(a, b):\n    return a * b\n\nprint(multiply(5, 3))', 3, 350, 2),

('Functions', 'Default Arguments', 'Use default parameter values', 'Create a power_up function with a default boost of 10 that increases a value.', 'def name(param=default):', '# Create power_up function\n', 'def power_up(value, boost=10):\n    return value + boost\n\nprint(power_up(50))', 3, 400, 3),

-- Advanced Topics (4 missions)
('Advanced Python', 'List Comprehension', 'Master list comprehensions', 'Double all numbers in [1, 2, 3, 4, 5] using list comprehension.', '[expression for item in list]', 'numbers = [1, 2, 3, 4, 5]\n# Use list comprehension\n', 'numbers = [1, 2, 3, 4, 5]\ndoubled = [x * 2 for x in numbers]\nprint(doubled)', 3, 400, 1),

('Advanced Python', 'Try-Except Quest', 'Handle errors gracefully', 'Try to convert user input to an integer, catch ValueError if it fails.', 'try:\n    # code\nexcept Error:', '# Write try-except block\nuser_input = "abc"\n', 'user_input = "abc"\ntry:\n    number = int(user_input)\n    print(number)\nexcept ValueError:\n    print("Invalid number!")', 3, 400, 2),

('Advanced Python', 'Class Creation', 'Create your first class', 'Create a Hero class with a name attribute and an __init__ method.', 'class Name:\n    def __init__(self):', '# Create Hero class\n', 'class Hero:\n    def __init__(self, name):\n        self.name = name\n\nhero = Hero("Arthur")\nprint(hero.name)', 3, 450, 3),

('Advanced Python', 'Lambda Functions', 'Use lambda expressions', 'Create a lambda function that squares a number.', 'lambda parameter: expression', '# Create lambda function\n', 'square = lambda x: x ** 2\nprint(square(5))', 3, 450, 4);