// --- WEBGL FLUID FIRE SHADER SYSTEM ---

const canvas = document.getElementById('glcanvas');
const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');

if (!gl) {
    alert('WebGL not supported, falling back on static background.');
}

// Shader programs
function compileShader(gl, source, type) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error('An error occurred compiling the shaders: ' + gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
    }
    return shader;
}

const vsSource = document.getElementById('vertex-shader').text;
const fsSource = document.getElementById('fragment-shader').text;

const vertexShader = compileShader(gl, vsSource, gl.VERTEX_SHADER);
const fragmentShader = compileShader(gl, fsSource, gl.FRAGMENT_SHADER);

const shaderProgram = gl.createProgram();
gl.attachShader(shaderProgram, vertexShader);
gl.attachShader(shaderProgram, fragmentShader);
gl.linkProgram(shaderProgram);

if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) {
    console.error('Unable to initialize the shader program: ' + gl.getProgramInfoLog(shaderProgram));
}

gl.useProgram(shaderProgram);

// Quad Buffer
const positions = new Float32Array([
    -1.0,  1.0,
     1.0,  1.0,
    -1.0, -1.0,
     1.0, -1.0,
]);

const positionBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

const positionAttributeLocation = gl.getAttribLocation(shaderProgram, "a_position");
gl.enableVertexAttribArray(positionAttributeLocation);
gl.vertexAttribPointer(positionAttributeLocation, 2, gl.FLOAT, false, 0, 0);

// Uniforms
const timeLocation = gl.getUniformLocation(shaderProgram, "u_time");
const resolutionLocation = gl.getUniformLocation(shaderProgram, "u_resolution");
const scrollLocation = gl.getUniformLocation(shaderProgram, "u_scroll");
const hoverLeftLocation = gl.getUniformLocation(shaderProgram, "u_hover_left");
const hoverRightLocation = gl.getUniformLocation(shaderProgram, "u_hover_right");

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// --- STATE MANAGEMENT ---
let time = 0;
let scrollY = 0;
let hoverLeftTarget = 0;
let hoverLeftCurrent = 0;
let hoverRightTarget = 0;
let hoverRightCurrent = 0;

// Hover Listeners
const blueSide = document.querySelector('.blue-side');
const redSide = document.querySelector('.red-side');
const root = document.documentElement;

blueSide.addEventListener('mouseenter', () => hoverLeftTarget = 1.0);
blueSide.addEventListener('mouseleave', () => hoverLeftTarget = 0.0);

redSide.addEventListener('mouseenter', () => hoverRightTarget = 1.0);
redSide.addEventListener('mouseleave', () => hoverRightTarget = 0.0);

// Trophy Mouse Follow logic
const trophyWrapper = document.getElementById('trophy-wrapper');
document.addEventListener('mousemove', (e) => {
    // Map mouse position to CSS variables for dynamic glow
    const rect = trophyWrapper.getBoundingClientRect();
    const x = e.clientX - rect.left; // x position within the element.
    const y = e.clientY - rect.top;  // y position within the element.
    root.style.setProperty('--mouse-x', `${x}px`);
    root.style.setProperty('--mouse-y', `${y}px`);
});

// Scroll Event & Antigravity Physics
window.addEventListener('scroll', () => {
    scrollY = window.scrollY;
    
    // Antigravity Parallax logic: Trophy moves slower than scroll
    // translateY simulates standard scrolling counter-action, keeping it pinned but dragging slightly
    // The hero section is 100vh. At 100vh scroll, it should float up slightly.
    const antigravityFactor = scrollY * 0.4; // 0.4 = Parallax multiplier
    trophyWrapper.style.transform = `translateY(${antigravityFactor}px)`;
});

// Render Loop
function render() {
    time += 0.01;
    gl.uniform1f(timeLocation, time);

    // Normalize scroll (0 to 1 over first 800px)
    const normalizedScroll = Math.min(scrollY / window.innerHeight, 1.0);
    gl.uniform1f(scrollLocation, normalizedScroll);

    // Smooth hover interpolations (lerp)
    hoverLeftCurrent += (hoverLeftTarget - hoverLeftCurrent) * 0.1;
    hoverRightCurrent += (hoverRightTarget - hoverRightCurrent) * 0.1;

    gl.uniform1f(hoverLeftLocation, hoverLeftCurrent);
    gl.uniform1f(hoverRightLocation, hoverRightCurrent);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    requestAnimationFrame(render);
}

requestAnimationFrame(render);


// --- INTERSECTION OBSERVER FOR KINETIC REVEALS ---
document.addEventListener('DOMContentLoaded', () => {
    const revealOptions = {
        threshold: 0.2, // Trigger when 20% visible
        rootMargin: "0px 0px -100px 0px" // Trigger slightly before screen bottom
    };

    const revealOnScroll = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('reveal-active');
                observer.unobserve(entry.target);
            }
        });
    }, revealOptions);

    const revealElements = document.querySelectorAll('.reveal-spring-left, .reveal-spring-right');
    revealElements.forEach(el => revealOnScroll.observe(el));
});
