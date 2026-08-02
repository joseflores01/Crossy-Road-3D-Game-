var gl = null;
var programInfo = null;

var dx = 1;
var dy = 0.25;

// Coordinate spaces grow linearly and stably now
var currentY = 0;
var targetCameraY = 0; 
var projection;
const maxStreets = 40; 
const deltaY = 0.3;

// Game State Variables
var currentScore = 0;
var highScore = 0;
var maxRowReached = 0;
var isGameOver = false;

// Input Trackers
var currentlyPressedKeys = {};  
var keyProcessed = {}; 

var theBox = null;

function handleKeyDown(event) { currentlyPressedKeys[event.keyCode] = true; }
function handleKeyUp(event) { currentlyPressedKeys[event.keyCode] = false; keyProcessed[event.keyCode] = false; }

function box()
{
    let data = 
    {
      position: 
      [
          // Front face
          -0.5, -0.5,  0.5,  0.5, -0.5,  0.5,  0.5,  0.5,  0.5,
          -0.5, -0.5,  0.5,  0.5,  0.5,  0.5, -0.5,  0.5,  0.5,
          // Back face
          -0.5, -0.5, -0.5, -0.5,  0.5, -0.5,  0.5,  0.5, -0.5,
          -0.5, -0.5, -0.5,  0.5,  0.5, -0.5,  0.5, -0.5, -0.5,
          // Top face
          -0.5,  0.5, -0.5, -0.5,  0.5,  0.5,  0.5,  0.5,  0.5,
          -0.5,  0.5, -0.5,  0.5,  0.5,  0.5,  0.5,  0.5, -0.5,
          // Bottom face
          -0.5, -0.5, -0.5,  0.5, -0.5, -0.5,  0.5, -0.5,  0.5,
          -0.5, -0.5, -0.5,  0.5, -0.5,  0.5, -0.5, -0.5,  0.5,
          // Right face
           0.5, -0.5, -0.5,  0.5,  0.5, -0.5,  0.5,  0.5,  0.5,
           0.5, -0.5, -0.5,  0.5,  0.5,  0.5,  0.5, -0.5,  0.5,
          // Left face
          -0.5, -0.5, -0.5, -0.5, -0.5,  0.5, -0.5,  0.5,  0.5,
          -0.5, -0.5, -0.5, -0.5,  0.5,  0.5, -0.5,  0.5, -0.5
      ],
      normal:
      [
        0,0,1, 0,0,1, 0,0,1, 0,0,1, 0,0,1, 0,0,1,
        0,0,-1, 0,0,-1, 0,0,-1, 0,0,-1, 0,0,-1, 0,0,-1,
        0,1,0, 0,1,0, 0,1,0, 0,1,0, 0,1,0, 0,1,0,
        0,-1,0, 0,-1,0, 0,-1,0, 0,-1,0, 0,-1,0, 0,-1,0,
        1,0,0, 1,0,0, 1,0,0, 1,0,0, 1,0,0, 1,0,0,
        -1,0,0, -1,0,0, -1,0,0, -1,0,0, -1,0,0, -1,0,0
      ]   
    };
    this.bufferInfo = twgl.createBufferInfoFromArrays(gl, data);
}

box.prototype = 
{
    constructor: box,
    render: function(color, position, size)
    {
        var shiftedPosition = [position[0], position[1] + currentY, position[2]];
        var uniforms = 
        {
            uColor: color,
            uDelta: shiftedPosition,
            uScale: size,
            uAspectRatio: window.innerWidth/window.innerHeight,
            uProjection: projection,
        };
        twgl.setBuffersAndAttributes(gl, programInfo, this.bufferInfo);
        twgl.setUniforms(programInfo, uniforms);
        twgl.drawBufferInfo(gl, this.bufferInfo);
    },
}

const car = 0;
const truck = 1;
const left = -1;
const right = 1;
const deltaX = 0.35; 

function vehicle(dir, x)
{
    this.type = Math.random() > 0.5 ? car : truck;
    this.color = [Math.random(), Math.random(), Math.random(), 1.0];
    this.direction  = dir;
    this.x  = x;
}

vehicle.prototype = 
{
    constructor: vehicle,
    render: function(laneY)
    {
        let ws = 0.07; 
        if (this.type == 0)
        {
            theBox.render(this.color, [this.x, laneY, 0.160], [0.3, 0.2, 0.1]);
            if (this.direction == left) {
                theBox.render([0.87, 0.87, 0.87, 1.0], [this.x+0.04, laneY, 0.25], [0.175, 0.15, 0.08]);
            } else {
                theBox.render([0.87, 0.87, 0.87, 1.0], [this.x-0.04, laneY, 0.25], [0.175, 0.15, 0.08]);
            }
            theBox.render([0.1,0.1,0.1,1.0], [this.x-0.075, laneY-0.07, 0.1], [ws, ws, ws]);
            theBox.render([0.1,0.1,0.1,1.0], [this.x+0.075, laneY-0.07, 0.1], [ws, ws, ws]);
            theBox.render([0.1,0.1,0.1,1.0], [this.x-0.075, laneY+0.07, 0.1], [ws, ws, ws]);
            theBox.render([0.1,0.1,0.1,1.0], [this.x+0.075, laneY+0.07, 0.1], [ws, ws, ws]);
        }
        else
        {
            theBox.render(this.color, [this.x, laneY, 0.22], [0.45, 0.2, 0.2]);
            if (this.direction == left)
            {
                theBox.render([0.87, 0.87, 0.87, 1.0], [this.x-0.2, laneY, 0.18], [0.23, 0.175, 0.15]);
                theBox.render([0.1,0.1,0.1,1.0], [this.x-0.25, laneY-0.06, 0.1], [ws, ws, ws]);
                theBox.render([0.1,0.1,0.1,1.0], [this.x+0.125, laneY-0.07, 0.1], [ws, ws, ws]);
                theBox.render([0.1,0.1,0.1,1.0], [this.x-0.25, laneY+0.06, 0.1], [ws, ws, ws]);
                theBox.render([0.1,0.1,0.1,1.0], [this.x+0.125, laneY+0.07, 0.1], [ws, ws, ws]);
            }
            else
            {
                theBox.render([0.87, 0.87, 0.87, 1.0], [this.x+0.2, laneY, 0.18], [0.23, 0.175, 0.15]);
                theBox.render([0.1,0.1,0.1,1.0], [this.x-0.125, laneY-0.07, 0.1], [ws, ws, ws]);
                theBox.render([0.1,0.1,0.1,1.0], [this.x+0.25, laneY-0.06, 0.1], [ws, ws, ws]);
                theBox.render([0.1,0.1,0.1,1.0], [this.x-0.125, laneY+0.07, 0.1], [ws, ws, ws]);
                theBox.render([0.1,0.1,0.1,1.0], [this.x+0.25, laneY+0.06, 0.1], [ws, ws, ws]);
            }
        }
    },
    
    update: function(time)
    {
        if (this.direction == left) {
            this.x -= deltaX * time;
            if (this.x < -4) this.x = 4;
        } else {
            this.x += deltaX * time;
            if (this.x > 4) this.x = -4;
        }
    }
}

function tree(x) 
{
    this.x = x;
    this.treeType = Math.random() > 0.5 ? "pine" : "round";
    this.colorTrunk = [0.40, 0.20, 0.08, 1.0]; 
    
    this.colorPineBase = [0.08, 0.35, 0.16, 1.0];
    this.colorPineMid =  [0.10, 0.42, 0.20, 1.0];
    this.colorPineTop =  [0.12, 0.48, 0.24, 1.0];

    this.colorRoundCenter = [0.12, 0.55, 0.15, 1.0];  
    this.colorRoundSides  = [0.15, 0.62, 0.18, 1.0];
    this.colorRoundCrown  = [0.20, 0.70, 0.22, 1.0];
}

tree.prototype = 
{
    constructor: tree,
    render: function(laneY) 
    {
        if (this.treeType === "pine") 
        {
            theBox.render(this.colorTrunk, [this.x, laneY, 0.1], [0.035, 0.035, 0.2]);
            theBox.render(this.colorPineBase, [this.x, laneY, 0.23], [0.18, 0.18, 0.09]);
            theBox.render(this.colorPineMid,  [this.x, laneY, 0.31], [0.13, 0.13, 0.08]);
            theBox.render(this.colorPineTop,  [this.x, laneY, 0.38], [0.08, 0.08, 0.07]);
        } 
        else 
        {
            theBox.render(this.colorTrunk, [this.x, laneY, 0.08], [0.05, 0.05, 0.16]);
            theBox.render(this.colorRoundCenter, [this.x, laneY, 0.24], [0.18, 0.18, 0.16]);
            theBox.render(this.colorRoundSides, [this.x - 0.05, laneY, 0.24], [0.13, 0.13, 0.12]);
            theBox.render(this.colorRoundSides, [this.x + 0.05, laneY, 0.24], [0.13, 0.13, 0.12]);
            theBox.render(this.colorRoundSides, [this.x, laneY - 0.04, 0.24], [0.13, 0.13, 0.12]);
            theBox.render(this.colorRoundSides, [this.x, laneY + 0.04, 0.24], [0.13, 0.13, 0.12]);
            theBox.render(this.colorRoundCrown, [this.x, laneY, 0.33], [0.12, 0.12, 0.10]);
        }
    }
};

const grass = 0;
const pavement = 1;

function street(rowIndex)
{
    this.rowIndex = rowIndex;
    if (rowIndex < 4) {
        this.type = grass;
    } else {
        this.type = (Math.random() > 0.45) ? pavement : grass;
    }
    
    this.dir = (Math.random() > 0.5) ? left : right;
    this.objects = [];
    this.speed = Math.random() * 0.5 + 0.6;
    this.populateObjects();
}

street.prototype = 
{
    constructor: street,
    render : function()
    {
        let laneY = -1 + this.rowIndex * deltaY + 0.5 * deltaY;
        if (this.type == grass)
        {
            theBox.render([0.2, 0.75, 0.2, 1.0], [0, laneY, 0], [8, deltaY, 0.1]);
            for (let i = 0; i < this.objects.length; i++) {
                this.objects[i].render(laneY);
            }
        }
        else
        {
            theBox.render([0.18, 0.18, 0.18, 1.0], [0, laneY, 0], [8, deltaY, 0.01]);
            let yellowPaint = [0.85, 0.65, 0.1, 1.0];
            for (let mx = -4.0; mx <= 4.0; mx += 0.5) {
                theBox.render(yellowPaint, [mx, laneY, 0.005], [0.2, 0.02, 0.001]);
            }

            for (let i=0; i<this.objects.length; i++)
                this.objects[i].render(laneY);
        }
    },
    
    update: function(time)
    {
        if (this.type == pavement)
        {
            // Progression Multiplier: Vehicles speed up by 4% per advanced row up to a maximum cap
            let dynamicSpeedMultiplier = 1 + (maxRowReached * 0.04);
            if (dynamicSpeedMultiplier > 2.5) dynamicSpeedMultiplier = 2.5; 

            for (let i=0; i<this.objects.length; i++)
                this.objects[i].update(time * this.speed * dynamicSpeedMultiplier);
        }
    },
    
    populateObjects : function()
    {
        this.objects = [];
        if (this.type == pavement)
        {
            for (let x = -3.5; x <= 3.5; x += 0.8)
            {
                if (Math.random() > 0.60)
                {
                    let newVehicle = new vehicle(this.dir, x);
                    this.objects.push(newVehicle);
                    x += (newVehicle.type === truck) ? 1.4 : 0.8; 
                }
            }
        }
        else if (this.type == grass)
        {
            let safetyGapX = (Math.round(Math.random() * 2) - 1) * 0.2;

            for (let x = -1.2; x <= 1.2; x += 0.25)
            {
                if (Math.abs(x - safetyGapX) < 0.2) continue;
                if (this.rowIndex < 4 && Math.abs(x) < 0.2) continue;
                
                if (Math.random() > 0.65)
                {
                    this.objects.push(new tree(x));
                }
            }
        }
    }
}

function player()
{
    this.pos = [0.0, -1 + deltaY * 0.5];
    this.angle = 0.0; 
}

player.prototype = 
{
    constructor: player,
    render: function()
    {
        let px = this.pos[0];
        let py = this.pos[1]; 
        let pz = 0.2; 
        let cos = Math.cos(this.angle);
        let sin = Math.sin(this.angle);

        function getRotatedPos(localX, localY, localZ) {
            let rx = localX * cos - localY * sin;
            let ry = localX * sin + localY * cos;
            return [px + rx, py + ry, pz + localZ];
        }

        function getRotatedScale(w, d, h) {
            let isSideways = Math.abs(cos) < 0.1; 
            return isSideways ? [d, w, h] : [w, d, h];
        }

        theBox.render([1.0, 1.0, 1.0, 1.0], [px, py, pz], getRotatedScale(0.1, 0.09, 0.09)); 
        theBox.render([1.0, 1.0, 1.0, 1.0], getRotatedPos(0.0, 0.03, 0.07), getRotatedScale(0.06, 0.06, 0.06)); 
        theBox.render([1.0, 0.6, 0.0, 1.0], getRotatedPos(0.0, 0.065, 0.07), getRotatedScale(0.03, 0.02, 0.02)); 
        theBox.render([0.9, 0.1, 0.1, 1.0], getRotatedPos(0.0, 0.02, 0.115), getRotatedScale(0.015, 0.04, 0.03)); 
        theBox.render([0.95, 0.95, 0.95, 1.0], getRotatedPos(-0.055, 0.0, 0.0), getRotatedScale(0.01, 0.06, 0.05)); 
        theBox.render([0.95, 0.95, 0.95, 1.0], getRotatedPos(0.055, 0.0, 0.0), getRotatedScale(0.01, 0.06, 0.05)); 
        theBox.render([1.0, 0.6, 0.0, 1.0], getRotatedPos(-0.025, 0.0, -0.055), getRotatedScale(0.015, 0.015, 0.03)); 
        theBox.render([1.0, 0.6, 0.0, 1.0], getRotatedPos(0.025, 0.0, -0.055), getRotatedScale(0.015, 0.015, 0.03)); 
    },
    
    reset: function() 
    {
        this.pos = [0.0, -1 + deltaY * 0.5];
        this.angle = 0.0;
        currentY = 0;
        targetCameraY = 0;
        
        // Reset score tracking states
        currentScore = 0;
        maxRowReached = 0;
        isGameOver = false;
        
        // Update DOM displays
        document.getElementById("score-val").innerText = currentScore;
        document.getElementById("gameover-modal").style.display = "none";
        
        streets = [];
        for (let i = 0; i < maxStreets; i++) {
            streets.push(new street(i));
        }
    },

    keypressed: function()
    {
        // Don't accept movements if game over modal is active
        if (isGameOver) return;

        let strideX = 0.2; 
        let strideY = deltaY; 

        function isNewKeyPress(keyCode) 
        {
            if (currentlyPressedKeys[keyCode] && !keyProcessed[keyCode]) {
                keyProcessed[keyCode] = true; 
                return true;
            }
            return false;
        }

        function hitTree(targetX, targetY) 
        {
            let checkRowIndex = Math.round((targetY - (-1 + deltaY * 0.5)) / deltaY);
            let targetStreet = streets.find(s => s.rowIndex === checkRowIndex);
            
            if (targetStreet && targetStreet.type === grass)
            {
                for (let k = 0; k < targetStreet.objects.length; k++) {
                    let item = targetStreet.objects[k];
                    let hitBuffer = (item.treeType === "round") ? 0.14 : 0.11;
                    if (Math.abs(targetX - item.x) < hitBuffer) {
                        return true;
                    }
                }
            }
            return false;
        }

        if (isNewKeyPress(37) || isNewKeyPress(65)) // Left
        {
            let nextX = this.pos[0] - strideX;
            this.angle = Math.PI / 2;
            if (nextX >= -1.2 && !hitTree(nextX, this.pos[1])) {
                this.pos[0] = nextX;
            }
        }
        else if (isNewKeyPress(39) || isNewKeyPress(68)) // Right
        {
            let nextX = this.pos[0] + strideX;
            this.angle = -Math.PI / 2;
            if (nextX <= 1.2 && !hitTree(nextX, this.pos[1])) {
                this.pos[0] = nextX;
            }
        }

        if (isNewKeyPress(38) || isNewKeyPress(87)) // Up
        {
            let nextY = this.pos[1] + strideY;
            this.angle = 0.0;
            if (!hitTree(this.pos[0], nextY)) 
            {
                this.pos[1] = nextY;
                if (this.pos[1] + targetCameraY > -0.2) 
                {
                    targetCameraY -= strideY;
                }
                
                let playerCurrentRow = Math.round((this.pos[1] - (-1 + deltaY * 0.5)) / deltaY);
                
                // Score Progression Calculation Logic
                if (playerCurrentRow > maxRowReached) {
                    maxRowReached = playerCurrentRow;
                    currentScore = maxRowReached;
                    document.getElementById("score-val").innerText = currentScore;
                    if (currentScore > highScore) {
                        highScore = currentScore;
                        document.getElementById("highscore-val").innerText = highScore;
                    }
                }

                let highestStreetIndex = streets[streets.length - 1].rowIndex;
                while (highestStreetIndex < playerCurrentRow + 25) {
                    highestStreetIndex++;
                    streets.push(new street(highestStreetIndex));
                }
                
                if (streets.length > maxStreets) {
                    streets = streets.filter(s => s.rowIndex >= playerCurrentRow - 10);
                }
            }
        }
        else if (isNewKeyPress(40) || isNewKeyPress(83)) // Down
        {
            let nextY = this.pos[1] - strideY;
            this.angle = Math.PI;
            if (nextY + targetCameraY >= -1.0 && !hitTree(this.pos[0], nextY)) {
                this.pos[1] = nextY;
            }
        }   
    }
}

var streets = [];
var pla = null;
var previousaTime = 0;

function checkVehicleCollisions()
{
    if (isGameOver) return;

    let px = pla.pos[0];
    let py = pla.pos[1];

    let checkRowIndex = Math.round((py - (-1 + deltaY * 0.5)) / deltaY);
    let targetStreet = streets.find(s => s.rowIndex === checkRowIndex);

    if (targetStreet && targetStreet.type === pavement)
    {
        for (let k = 0; k < targetStreet.objects.length; k++) 
        {
            let v = targetStreet.objects[k];
            let halfWidth = (v.type === truck) ? 0.25 : 0.16; 
            
            if (px > (v.x - halfWidth - 0.06) && px < (v.x + halfWidth + 0.06)) 
            {
                // Trigger Lost State
                isGameOver = true;
                document.getElementById("modal-score-val").innerText = currentScore;
                document.getElementById("gameover-modal").style.display = "flex";
                return;
            }
        }
    }
}

function render(time) 
{
    var delta = (time - previousaTime) / 1000.0;
    previousaTime = time;

    twgl.resizeCanvasToDisplaySize(gl.canvas);
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(programInfo.program);

    currentY += (targetCameraY - currentY) * 0.08; 

    pla.keypressed();
    checkVehicleCollisions(); 

    for (let i = 0; i < streets.length; i++) {
        // Stop movement calculations entirely if the game is over
        if (!isGameOver) {
            streets[i].update(delta);
        }
        streets[i].render();
    }

    pla.render();

    requestAnimationFrame(render);
}

function init()
{
    var canvas = document.getElementById("gl-canvas");
    try 
    {
        gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
        if (!gl) {
            alert("Error with WebGL");
            return;
        }
    }
    catch(e) 
    {
        alert("Error with WebGL");
        return;
    }
    programInfo = twgl.createProgramInfo(gl, ["vs", "fs"]);
    projection = twgl.m4.perspective(55 * Math.PI / 180.0, window.innerWidth/window.innerHeight, 0.1, 20);

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL); 

    theBox = new box();

    for (let i = 0; i < maxStreets; i++)
    {
        streets.push(new street(i));
    }
    pla = new player();

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp); 

    // Setup Restart UI Button Hook
    document.getElementById("restart-btn").addEventListener("click", function() {
        pla.reset();
    });

    requestAnimationFrame(render);
}

init();