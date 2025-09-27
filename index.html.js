import { useState, useEffect, useRef, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "/components/ui/card";
import { Button } from "/components/ui/button";

interface Position {
  x: number;
  y: number;
}

interface GameState {
  snake: Position[];
  food: Position;
  direction: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
  gameOver: boolean;
  paused: boolean;
  score: number;
  gameStarted: boolean;
}

const GRID_SIZE = 20;
const CANVAS_SIZE = 400;

const SnakeGame = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<GameState>({
    snake: [{ x: 10, y: 10 }],
    food: { x: 5, y: 5 },
    direction: 'RIGHT',
    gameOver: false,
    paused: false,
    score: 0,
    gameStarted: false,
  });

  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [showControls, setShowControls] = useState(false);

  // Detect touch device
  useEffect(() => {
    const checkTouchDevice = () => {
      setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
    };
    
    checkTouchDevice();
    window.addEventListener('resize', checkTouchDevice);
    return () => window.removeEventListener('resize', checkTouchDevice);
  }, []);

  // Generate random food position
  const generateFood = useCallback((): Position => {
    return {
      x: Math.floor(Math.random() * (CANVAS_SIZE / GRID_SIZE)),
      y: Math.floor(Math.random() * (CANVAS_SIZE / GRID_SIZE)),
    };
  }, []);

  // Initialize game
  const initGame = useCallback(() => {
    const newFood = generateFood();
    setGameState({
      snake: [{ x: 10, y: 10 }],
      food: newFood,
      direction: 'RIGHT',
      gameOver: false,
      paused: false,
      score: 0,
      gameStarted: true,
    });
  }, [generateFood]);

  // Game loop
  useEffect(() => {
    if (!gameState.gameStarted || gameState.paused || gameState.gameOver) return;

    const gameLoop = setInterval(() => {
      setGameState(prevState => {
        const head = { ...prevState.snake[0] };
        
        // Move head based on direction
        switch (prevState.direction) {
          case 'UP':
            head.y -= 1;
            break;
          case 'DOWN':
            head.y += 1;
            break;
          case 'LEFT':
            head.x -= 1;
            break;
          case 'RIGHT':
            head.x += 1;
            break;
        }

        // Check wall collision
        if (
          head.x < 0 || head.x >= CANVAS_SIZE / GRID_SIZE ||
          head.y < 0 || head.y >= CANVAS_SIZE / GRID_SIZE
        ) {
          return { ...prevState, gameOver: true };
        }

        // Check self collision
        if (prevState.snake.some(segment => segment.x === head.x && segment.y === head.y)) {
          return { ...prevState, gameOver: true };
        }

        const newSnake = [head, ...prevState.snake];
        
        // Check food collision
        if (head.x === prevState.food.x && head.y === prevState.food.y) {
          const newFood = generateFood();
          return {
            ...prevState,
            snake: newSnake,
            food: newFood,
            score: prevState.score + 10,
          };
        } else {
          // Remove tail if no food eaten
          newSnake.pop();
          return { ...prevState, snake: newSnake };
        }
      });
    }, 150);

    return () => clearInterval(gameLoop);
  }, [gameState.gameStarted, gameState.paused, gameState.gameOver, generateFood]);

  // Draw game
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = 'hsl(0 0% 98%)';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Draw grid
    ctx.strokeStyle = 'hsl(0 0% 94%)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= CANVAS_SIZE; x += GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CANVAS_SIZE);
      ctx.stroke();
    }
    for (let y = 0; y <= CANVAS_SIZE; y += GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_SIZE, y);
      ctx.stroke();
    }

    // Draw snake
    gameState.snake.forEach((segment, index) => {
      ctx.fillStyle = index === 0 ? 'hsl(142 76% 36%)' : 'hsl(142 76% 46%)';
      ctx.fillRect(
        segment.x * GRID_SIZE,
        segment.y * GRID_SIZE,
        GRID_SIZE - 1,
        GRID_SIZE - 1
      );
    });

    // Draw food
    ctx.fillStyle = 'hsl(0 84% 60%)';
    ctx.fillRect(
      gameState.food.x * GRID_SIZE,
      gameState.food.y * GRID_SIZE,
      GRID_SIZE - 1,
      GRID_SIZE - 1
    );
  }, [gameState]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!gameState.gameStarted || gameState.gameOver) return;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          e.preventDefault();
          setGameState(prev => prev.direction !== 'DOWN' ? { ...prev, direction: 'UP' } : prev);
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          e.preventDefault();
          setGameState(prev => prev.direction !== 'UP' ? { ...prev, direction: 'DOWN' } : prev);
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          e.preventDefault();
          setGameState(prev => prev.direction !== 'RIGHT' ? { ...prev, direction: 'LEFT' } : prev);
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          e.preventDefault();
          setGameState(prev => prev.direction !== 'LEFT' ? { ...prev, direction: 'RIGHT' } : prev);
          break;
        case ' ':
          e.preventDefault();
          setGameState(prev => ({ ...prev, paused: !prev.paused }));
          break;
        case 'Escape':
          e.preventDefault();
          setGameState(prev => ({ ...prev, paused: true }));
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState.gameStarted, gameState.gameOver]);

  // Touch controls handler
  const handleDirectionChange = (direction: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT') => {
    if (!gameState.gameStarted || gameState.gameOver) return;
    
    setGameState(prev => {
      // Prevent 180-degree turns
      if (
        (direction === 'UP' && prev.direction === 'DOWN') ||
        (direction === 'DOWN' && prev.direction === 'UP') ||
        (direction === 'LEFT' && prev.direction === 'RIGHT') ||
        (direction === 'RIGHT' && prev.direction === 'LEFT')
      ) {
        return prev;
      }
      return { ...prev, direction };
    });
  };

  // Toggle controls visibility for mobile
  const toggleControls = () => {
    setShowControls(prev => !prev);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-foreground">
            Snake Game
          </CardTitle>
          <div className="flex justify-between items-center mt-2">
            <span className="text-lg font-semibold text-primary">
              Score: {gameState.score}
            </span>
            {isTouchDevice && (
              <Button
                variant="outline"
                size="sm"
                onClick={toggleControls}
                className="text-xs"
              >
                {showControls ? 'Hide Controls' : 'Show Controls'}
              </Button>
            )}
          </div>
        </CardHeader>
        
        <CardContent className="flex flex-col items-center space-y-4">
          {/* Game Canvas */}
          <div className="relative border-2 border-border rounded-lg overflow-hidden">
            <canvas
              ref={canvasRef}
              width={CANVAS_SIZE}
              height={CANVAS_SIZE}
              className="block"
            />
            
            {/* Game Over Overlay */}
            {gameState.gameOver && (
              <div className="absolute inset-0 bg-background/90 flex flex-col items-center justify-center space-y-4">
                <h3 className="text-2xl font-bold text-destructive">Game Over!</h3>
                <p className="text-lg text-foreground">Final Score: {gameState.score}</p>
                <Button onClick={initGame} className="bg-primary text-primary-foreground">
                  Play Again
                </Button>
              </div>
            )}
            
            {/* Pause Overlay */}
            {gameState.paused && !gameState.gameOver && (
              <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
                <div className="text-center space-y-4">
                  <h3 className="text-2xl font-bold text-foreground">Paused</h3>
                  <Button 
                    onClick={() => setGameState(prev => ({ ...prev, paused: false }))}
                    className="bg-primary text-primary-foreground"
                  >
                    Resume
                  </Button>
                </div>
              </div>
            )}
            
            {/* Start Screen */}
            {!gameState.gameStarted && (
              <div className="absolute inset-0 bg-background/90 flex flex-col items-center justify-center space-y-6">
                <h3 className="text-3xl font-bold text-primary">Snake Game</h3>
                <div className="text-center space-y-2 text-foreground">
                  <p>Use arrow keys or WASD to move</p>
                  <p>Space to pause, ESC to menu</p>
                </div>
                <Button onClick={initGame} className="bg-primary text-primary-foreground text-lg px-8 py-3">
                  Start Game
                </Button>
              </div>
            )}
          </div>

          {/* Mobile Touch Controls */}
          {isTouchDevice && showControls && (
            <div className="w-full space-y-4">
              {/* Direction Pad */}
              <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto">
                <div></div>
                <Button
                  variant="outline"
                  size="lg"
                  onTouchStart={() => handleDirectionChange('UP')}
                  className="h-16 aspect-square"
                >
                  ↑
                </Button>
                <div></div>
                
                <Button
                  variant="outline"
                  size="lg"
                  onTouchStart={() => handleDirectionChange('LEFT')}
                  className="h-16 aspect-square"
                >
                  ←
                </Button>
                <div className="bg-muted rounded-lg flex items-center justify-center">
                  <span className="text-muted-foreground">Move</span>
                </div>
                <Button
                  variant="outline"
                  size="lg"
                  onTouchStart={() => handleDirectionChange('RIGHT')}
                  className="h-16 aspect-square"
                >
                  →
                </Button>
                
                <div></div>
                <Button
                  variant="outline"
                  size="lg"
                  onTouchStart={() => handleDirectionChange('DOWN')}
                  className="h-16 aspect-square"
                >
                  ↓
                </Button>
                <div></div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-center space-x-4">
                <Button
                  variant="secondary"
                  onTouchStart={() => setGameState(prev => ({ ...prev, paused: !prev.paused }))}
                  className="flex-1"
                >
                  {gameState.paused ? 'Resume' : 'Pause'}
                </Button>
                {gameState.gameOver && (
                  <Button
                    onClick={initGame}
                    className="flex-1 bg-primary text-primary-foreground"
                  >
                    Restart
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Desktop Controls Info */}
          {!isTouchDevice && gameState.gameStarted && !gameState.gameOver && (
            <div className="text-center text-sm text-muted-foreground space-y-1">
              <p>Arrow Keys or WASD to move • Space to pause • ESC for menu</p>
            </div>
          )}

          {/* Action Buttons for Desktop */}
          <div className="flex space-x-2">
            {!gameState.gameStarted ? (
              <Button onClick={initGame} className="bg-primary text-primary-foreground flex-1">
                Start Game
              </Button>
            ) : (
              <>
                {!gameState.gameOver && (
                  <Button
                    variant="outline"
                    onClick={() => setGameState(prev => ({ ...prev, paused: !prev.paused }))}
                    className="flex-1"
                  >
                    {gameState.paused ? 'Resume' : 'Pause'}
                  </Button>
                )}
                <Button
                  onClick={initGame}
                  className="flex-1 bg-primary text-primary-foreground"
                >
                  {gameState.gameOver ? 'Play Again' : 'Restart'}
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SnakeGame;
