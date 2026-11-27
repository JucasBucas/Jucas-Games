from tkinter import *
import random
import os

# === Game Settings ===
GAME_WIDTH = 500
GAME_HEIGHT = 500
SPEED = 100
SPACE_SIZE = 50
BODY_PARTS = 3
SNAKE_COLOR = "#6BFF6B"   # Light green
SNAKE_OUTLINE = "#00AA00" # Outline for 3D effect
FOOD_COLOR = "#FF6347"
BACKGROUND_COLOR = "#1e1e1e"
TELEPORTING_EDGES = False
HIGHSCORE_FILE = "highscore.txt"

# === High Score ===
def load_highscore():
    if os.path.exists(HIGHSCORE_FILE):
        try:
            return int(open(HIGHSCORE_FILE).read())
        except:
            return 0
    return 0

def save_highscore(score):
    with open(HIGHSCORE_FILE, "w") as f:
        f.write(str(score))

# === Classes ===
class Snake:
    def __init__(self):
        self.body_size = BODY_PARTS
        self.coordinates = [[0, 0] for _ in range(BODY_PARTS)]
        self.squares = []
        for x, y in self.coordinates:
            segment = canvas.create_oval(x+4, y+4, x + SPACE_SIZE-4, y + SPACE_SIZE-4,
                                         fill=SNAKE_COLOR, outline=SNAKE_OUTLINE, width=2)
            self.squares.append(segment)

class Food:
    def __init__(self):
        x = random.randint(0, int(GAME_WIDTH / SPACE_SIZE) - 1) * SPACE_SIZE
        y = random.randint(0, int(GAME_HEIGHT / SPACE_SIZE) - 1) * SPACE_SIZE
        self.coordinates = [x, y]
        canvas.create_oval(x+6, y+6, x + SPACE_SIZE-6, y + SPACE_SIZE-6,
                           fill=FOOD_COLOR, outline="", tag="food")

# === Game Logic ===
def next_turn(snake, food):
    global score, highscore
    if paused:
        window.after(SPEED, next_turn, snake, food)
        return

    x, y = snake.coordinates[0]
    if direction == "up": y -= SPACE_SIZE
    elif direction == "down": y += SPACE_SIZE
    elif direction == "left": x -= SPACE_SIZE
    elif direction == "right": x += SPACE_SIZE

    if TELEPORTING_EDGES:
        x %= GAME_WIDTH
        y %= GAME_HEIGHT

    snake.coordinates.insert(0, (x, y))
    segment = canvas.create_oval(x+4, y+4, x + SPACE_SIZE-4, y + SPACE_SIZE-4,
                                 fill=SNAKE_COLOR, outline=SNAKE_OUTLINE, width=2)
    snake.squares.insert(0, segment)

    if x == food.coordinates[0] and y == food.coordinates[1]:
        score += 1
        label.config(text=f"Score: {score}    High Score: {highscore}")
        canvas.delete("food")
        food = Food()
        if score > highscore:
            highscore = score
            save_highscore(highscore)
    else:
        del snake.coordinates[-1]
        canvas.delete(snake.squares[-1])
        del snake.squares[-1]

    if not TELEPORTING_EDGES and check_collisions(snake):
        game_over()
    else:
        window.after(SPEED, next_turn, snake, food)

def check_collisions(snake):
    x, y = snake.coordinates[0]
    if x < 0 or x >= GAME_WIDTH or y < 0 or y >= GAME_HEIGHT:
        return True
    if (x, y) in snake.coordinates[1:]:
        return True
    return False

def change_direction(new_dir):
    global direction
    opposites = {'up': 'down', 'down': 'up', 'left': 'right', 'right': 'left'}
    if new_dir != opposites.get(direction):
        direction = new_dir

def toggle_pause(event=None):
    global paused
    paused = not paused

def game_over():
    canvas.delete(ALL)
    canvas.create_text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 60,
                       font=('Helvetica Neue', 60, 'bold'),
                       text="GAME OVER", fill="#FF4C4C", tag="gameover")
    canvas.create_text(GAME_WIDTH / 2, GAME_HEIGHT / 2,
                       font=('Helvetica Neue', 30),
                       text=f"Score: {score}", fill="white")
    restart_button.place(x=GAME_WIDTH / 2 - 140, y=GAME_HEIGHT / 2 + 100)
    quit_button.place(x=GAME_WIDTH / 2 + 20, y=GAME_HEIGHT / 2 + 100)

def restart_game():
    global snake, food, direction, score, paused
    canvas.delete(ALL)
    restart_button.place_forget()
    quit_button.place_forget()
    score = 0
    paused = False
    direction = 'down'
    label.config(text=f"Score: {score}    High Score: {highscore}")
    snake = Snake()
    food = Food()
    next_turn(snake, food)

def quit_game():
    window.destroy()

window = Tk()
window.title("Snake Game")
window.resizable(False, False)

score = 0
paused = False
direction = 'down'
highscore = load_highscore()

label = Label(window, text=f"Score: {score}    High Score: {highscore}",
              font=('Helvetica Neue', 24), bg="#2b2b2b", fg="white", pady=10)
label.pack(fill=X)

canvas = Canvas(window, bg=BACKGROUND_COLOR, width=GAME_WIDTH, height=GAME_HEIGHT,
                bd=0, highlightthickness=0)
canvas.pack()

restart_button = Button(window, text="Restart", font=("Helvetica Neue", 16, "bold"),
                        bg="#4CAF50", fg="white", relief=FLAT, padx=20, pady=5,
                        activebackground="#66bb6a", command=restart_game)

quit_button = Button(window, text="Quit", font=("Helvetica Neue", 16, "bold"),
                     bg="#F44336", fg="white", relief=FLAT, padx=20, pady=5,
                     activebackground="#e57373", command=quit_game)

# Center window
window.update()
x = (window.winfo_screenwidth() - window.winfo_width()) // 2
y = (window.winfo_screenheight() - window.winfo_height()) // 2
window.geometry(f"{window.winfo_width()}x{window.winfo_height()}+{x}+{y}")

# Key bindings: Arrows + WASD + Pause
window.bind('<Left>', lambda e: change_direction('left'))
window.bind('<Right>', lambda e: change_direction('right'))
window.bind('<Up>', lambda e: change_direction('up'))
window.bind('<Down>', lambda e: change_direction('down'))
window.bind('a', lambda e: change_direction('left'))
window.bind('d', lambda e: change_direction('right'))
window.bind('w', lambda e: change_direction('up'))
window.bind('s', lambda e: change_direction('down'))
window.bind('p', toggle_pause)

# Start game
snake = Snake()
food = Food()
next_turn(snake, food)

window.mainloop()
