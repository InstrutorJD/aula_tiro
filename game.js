const canvas = document.getElementById("jogoCanvas");
const ctx = canvas.getContext("2d");

window.addEventListener("DOMContentLoaded", function() {
    const btnIniciar = document.getElementById("btnIniciar");
    btnIniciar.addEventListener("click", iniciarJogo);
    
    
    document.getElementById("nomeP1").addEventListener("keypress", function(e) {
        if (e.key === "Enter") iniciarJogo();
    });
    document.getElementById("nomeP2").addEventListener("keypress", function(e) {
        if (e.key === "Enter") iniciarJogo();
    });
});

function iniciarJogo() {
    const nomeP1 = document.getElementById("nomeP1").value.trim() || "Azul";
    const nomeP2 = document.getElementById("nomeP2").value.trim() || "Vermelho";
    
    p1.nome = nomeP1;
    p2.nome = nomeP2;
    
    document.getElementById("nomeBoxP1").innerText = nomeP1 + " (WASD + Espaço/Q)";
    document.getElementById("nomeBoxP2").innerText = nomeP2 + " (Setas + Enter/P)";
    
    document.getElementById("modalNomes").style.display = "none";
    
    
    desenhar();
}


let jogoAtivo = true;
let obstaculos = [];
let ultimoSpawnObstaculo = 0;
const intervaloSpawnObstaculo = 2000; 
let scoreP1 = 0;
let scoreP2 = 0;
let rodadaEm = false;
let fragmentos = [];


const p1 = {
    x: 50, y: 180, cor: "#3498db", 
    vel: 5, velTiro: 7, 
    tiros: [], cooldown: 0,
    nome: "Player 1", statusId: "statusP1",
    laserAtivo: 0, laserCooldown: 0
};

const p2 = {
    x: 720, y: 180, cor: "#e74c3c", 
    vel: 5, velTiro: 7, 
    tiros: [], cooldown: 0,
    nome: "Player 2", statusId: "statusP2",
    laserAtivo: 0, laserCooldown: 0
};

const teclas = {};


window.onkeydown = (e) => teclas[e.code] = true;
window.onkeyup = (e) => teclas[e.code] = false;

function processarEntrada() {
    
    if (teclas["KeyW"] && p1.y > 0) p1.y -= p1.vel;
    if (teclas["KeyS"] && p1.y < canvas.height - 30) p1.y += p1.vel;
    if (teclas["KeyA"] && p1.x > 0) p1.x -= p1.vel;
    if (teclas["KeyD"] && p1.x < canvas.width - 30) p1.x += p1.vel;
    if (teclas["Space"] && p1.cooldown <= 0) disparar(p1, 1);
    if (teclas["KeyQ"] && p1.laserCooldown <= 0 && p1.laserAtivo <= 0) {
        p1.laserAtivo = 120; // 2 segundos a 60fps
    }
    if (teclas["KeyQ"] && p1.laserAtivo > 0 && p1.cooldown <= 0) disparar(p1, 1);

    
    if (teclas["ArrowUp"] && p2.y > 0) p2.y -= p2.vel;
    if (teclas["ArrowDown"] && p2.y < canvas.height - 30) p2.y += p2.vel;
    if (teclas["ArrowLeft"] && p2.x > 0) p2.x -= p2.vel;
    if (teclas["ArrowRight"] && p2.x < canvas.width - 30) p2.x += p2.vel;
    if (teclas["Enter"] && p2.cooldown <= 0) disparar(p2, -1);
    if (teclas["KeyP"] && p2.laserCooldown <= 0 && p2.laserAtivo <= 0) {
        p2.laserAtivo = 120;
    }
    if (teclas["KeyP"] && p2.laserAtivo > 0 && p2.cooldown <= 0) disparar(p2, -1);
}

function disparar(p, direcao) {
    let tipo = p.laserAtivo > 0 ? 'laser' : 'normal';
    p.tiros.push({ x: p.x, y: p.y + 12, dir: direcao, tipo: tipo });
    p.cooldown = tipo === 'laser' ? 10 : 20; // cooldown menor para laser durante ativo
}

function atualizar() {
    if (!jogoAtivo) return;

    processarEntrada();

    if (p1.cooldown > 0) p1.cooldown--;
    if (p2.cooldown > 0) p2.cooldown--;

    // Gerenciar laser P1
    if (p1.laserAtivo > 0) {
        p1.laserAtivo--;
        if (p1.laserAtivo == 0) {
            p1.laserCooldown = 300; // 5 segundos
        }
    } else if (p1.laserCooldown > 0) {
        p1.laserCooldown--;
    }

    // Gerenciar laser P2
    if (p2.laserAtivo > 0) {
        p2.laserAtivo--;
        if (p2.laserAtivo == 0) {
            p2.laserCooldown = 300;
        }
    } else if (p2.laserCooldown > 0) {
        p2.laserCooldown--;
    }

    
    for (let i = p1.tiros.length - 1; i >= 0; i--) {
        p1.tiros[i].x += p1.velTiro;
        
        if (
            p1.tiros[i].x < p2.x + 30 &&
            p1.tiros[i].x + 10 > p2.x &&
            p1.tiros[i].y < p2.y + 30 &&
            p1.tiros[i].y + 5 > p2.y
        ) {
            aplicarPenalidade(p2);
            p1.tiros.splice(i, 1);
        } else if (p1.tiros[i].x > canvas.width || p1.tiros[i].x < 0) {
            p1.tiros.splice(i, 1);
        } else {
            
            verificarColisaoTiroObstaculo(p1.tiros[i], p1.tiros, i);
        }
    }

    
    for (let i = p2.tiros.length - 1; i >= 0; i--) {
        p2.tiros[i].x -= p2.velTiro;
        
        if (
            p2.tiros[i].x < p1.x + 30 &&
            p2.tiros[i].x + 10 > p1.x &&
            p2.tiros[i].y < p1.y + 30 &&
            p2.tiros[i].y + 5 > p1.y
        ) {
            aplicarPenalidade(p1);
            p2.tiros.splice(i, 1);
        } else if (p2.tiros[i].x > canvas.width || p2.tiros[i].x < 0) {
            p2.tiros.splice(i, 1);
        } else {
            
            verificarColisaoTiroObstaculo(p2.tiros[i], p2.tiros, i);
        }
    }

    
    let tempoAtual = Date.now();
    if (tempoAtual - ultimoSpawnObstaculo > intervaloSpawnObstaculo) {
        spawnObstaculo();
        ultimoSpawnObstaculo = tempoAtual;
    }

    // 

    for (let i = obstaculos.length - 1; i >= 0; i--) {
        if (!obstaculos[i]) continue; 
        
        obstaculos[i].y += 3; 
        
        
        verificarColisaoObstaculo(obstaculos[i], p1, i);
        verificarColisaoObstaculo(obstaculos[i], p2, i);
        
        
        if (obstaculos[i] && obstaculos[i].y > canvas.height) {
            obstaculos.splice(i, 1);
        }
    }
    
    
    obstaculos = obstaculos.filter(obs => !obs.removido);

    // Atualizar fragmentos
    for (let i = fragmentos.length - 1; i >= 0; i--) {
        let frag = fragmentos[i];
        frag.x += frag.velX;
        frag.y += frag.velY;
        
        verificarColisaoFragmento(frag, p1);
        verificarColisaoFragmento(frag, p2);
        
        if (frag.y > canvas.height || frag.x < 0 || frag.x > canvas.width) {
            fragmentos.splice(i, 1);
        }
    }
}

function verificarColisao(tiro, alvo, listaTiros, index) {
    
    if (tiro.x > canvas.width || tiro.x < 0) {
        listaTiros.splice(index, 1);
    } else if (
        tiro.x < alvo.x + 30 &&
        tiro.x + (tiro.tipo === 'laser' ? 30 : 10) > alvo.x &&
        tiro.y < alvo.y + 30 &&
        tiro.y + (tiro.tipo === 'laser' ? 15 : 5) > alvo.y
    ) {
        let dano = tiro.tipo === 'laser' ? 3 : 1;
        aplicarPenalidade(alvo, dano);
        listaTiros.splice(index, 1);
    }
}

function aplicarPenalidade(alvo, dano = 1) {
    for (let i = 0; i < dano; i++) {
        if (alvo.vel > 1) {
            alvo.vel -= 0.8;
            alvo.velTiro -= 0.5;
        }
    }
    
    let porcentagem = Math.round((alvo.vel / 5) * 100);
    
    
    document.getElementById(alvo.statusId).innerText = porcentagem + "%";
    
    
    let barraId = alvo === p1 ? "barraP1" : "barraP2";
    document.getElementById(barraId).style.width = porcentagem + "%";
    
    
    verificarGameOver(alvo);
}

function spawnObstaculo() {
    let x = Math.random() * (canvas.width - 25);
    obstaculos.push({ x: x, y: -25, tamanho: 25 });
}

function verificarColisaoObstaculo(obstaculo, alvo, index) {
    if (
        obstaculo.x < alvo.x + 30 &&
        obstaculo.x + obstaculo.tamanho > alvo.x &&
        obstaculo.y < alvo.y + 30 &&
        obstaculo.y + obstaculo.tamanho > alvo.y
    ) {
        
        aplicarPenalidade(alvo);
        
        obstaculo.removido = true;
    }
}

function verificarColisaoFragmento(fragmento, alvo) {
    if (
        fragmento.x < alvo.x + 30 &&
        fragmento.x + fragmento.tamanho > alvo.x &&
        fragmento.y < alvo.y + 30 &&
        fragmento.y + fragmento.tamanho > alvo.y
    ) {
        
        aplicarPenalidade(alvo);
        
        fragmento.removido = true; // marcar para remover
    }
}

function verificarGameOver(jogador) {
    let porcentagem = Math.round((jogador.vel / 5) * 100);
    if (porcentagem <= 4 && !rodadaEm) {
        rodadaEm = true;
        jogoAtivo = false;
        
        
        let vencedor = "";
        if (jogador === p1) {
            scoreP2++;
            vencedor = p2.nome;
        } else {
            scoreP1++;
            vencedor = p1.nome;
        }
        
        
        atualizarPlacar();
        
        
        mostrarResultado(vencedor);
        
        
        if (scoreP1 >= 2) {
            setTimeout(() => {
                mostrarVitoria(p1.nome);
            }, 2500);
        } else if (scoreP2 >= 2) {
            setTimeout(() => {
                mostrarVitoria(p2.nome);
            }, 2500);
        } else {
            
            setTimeout(resetarRodada, 2500);
        }
    }
}

function mostrarResultado(vencedor) {
    const modal = document.getElementById("modalResultado");
    const textoResultado = document.getElementById("textoResultado");
    const placarP1 = document.getElementById("placarResultadoP1");
    const placarP2 = document.getElementById("placarResultadoP2");
    
    textoResultado.innerText = vencedor + " VENCEU!";
    placarP1.innerText = scoreP1;
    placarP2.innerText = scoreP2;
    
    modal.style.display = "flex";
    
    
    setTimeout(() => {
        modal.style.display = "none";
    }, 2500);
}

function mostrarVitoria(nomeVencedor) {
    const modal = document.getElementById("modalVitoria");
    const nomeElement = document.getElementById("nomeVencedorSerie");
    const btnNovoJogo = document.getElementById("btnNovoJogo");
    
    nomeElement.innerText = nomeVencedor.toUpperCase();
    modal.style.display = "flex";
    
    btnNovoJogo.addEventListener("click", () => {
        location.reload();
    });
}

function resetarRodada() {
    
    p1.vel = 5;
    p1.velTiro = 7;
    p2.vel = 5;
    p2.velTiro = 7;
    
    
    p1.tiros = [];
    p2.tiros = [];
    p1.laserAtivo = 0;
    p1.laserCooldown = 0;
    p2.laserAtivo = 0;
    p2.laserCooldown = 0;
    
    
    obstaculos = [];
    fragmentos = [];
    
    
    p1.x = 50;
    p1.y = 180;
    p2.x = 720;
    p2.y = 180;
    
    
    document.getElementById("statusP1").innerText = "100%";
    document.getElementById("statusP2").innerText = "100%";
    document.getElementById("barraP1").style.width = "100%";
    document.getElementById("barraP2").style.width = "100%";
    
    
    rodadaEm = false;
    jogoAtivo = true;
    ultimoSpawnObstaculo = Date.now();
}

function atualizarPlacar() {
    document.getElementById("placar").innerText = "P1: " + scoreP1 + " | P2: " + scoreP2;
}

function verificarColisaoTiroObstaculo(tiro, listaTiros, index) {
    for (let i = obstaculos.length - 1; i >= 0; i--) {
        let obs = obstaculos[i];
        if (
            tiro.x < obs.x + obs.tamanho &&
            tiro.x + (tiro.tipo === 'laser' ? 30 : 10) > obs.x && // ajustar largura para laser
            tiro.y < obs.y + obs.tamanho &&
            tiro.y + (tiro.tipo === 'laser' ? 15 : 5) > obs.y
        ) {
            
            listaTiros.splice(index, 1);
            
            if (tiro.tipo !== 'laser') {
                // Criar fragmentos apenas para tiros normais
                let numFragmentos = 4;
                for (let j = 0; j < numFragmentos; j++) {
                    fragmentos.push({
                        x: obs.x + Math.random() * obs.tamanho,
                        y: obs.y + Math.random() * obs.tamanho,
                        tamanho: 10,
                        velX: (Math.random() - 0.5) * 4,
                        velY: 2 + Math.random() * 2
                    });
                }
            }
            
            obstaculos.splice(i, 1);
            return;
        }
    }
}

function desenhar() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    
    ctx.fillStyle = p1.cor;
    ctx.fillRect(p1.x, p1.y, 30, 30);
    
    ctx.fillStyle = p2.cor;
    ctx.fillRect(p2.x, p2.y, 30, 30);

    ctx.fillStyle = "yellow";
    for (let t of p1.tiros) {
        if (t.tipo === 'laser') {
            ctx.fillStyle = "red";
            ctx.fillRect(t.x, t.y, 30, 15); // maior
            ctx.fillStyle = "yellow";
        } else {
            ctx.fillRect(t.x, t.y, 10, 5);
        }
    }

    
    ctx.fillStyle = "orange";
    for (let t of p2.tiros) {
        if (t.tipo === 'laser') {
            ctx.fillStyle = "purple";
            ctx.fillRect(t.x, t.y, 30, 15);
            ctx.fillStyle = "orange";
        } else {
            ctx.fillRect(t.x, t.y, 10, 5);
        }
    }

    
    ctx.fillStyle = "#f39c12"; 
    for (let obs of obstaculos) {
        ctx.fillRect(obs.x, obs.y, obs.tamanho, obs.tamanho);
        
        ctx.strokeStyle = "#e67e22";
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x, obs.y, obs.tamanho, obs.tamanho);
    }

    // Desenhar fragmentos
    ctx.fillStyle = "#e74c3c"; // cor diferente para fragmentos
    for (let frag of fragmentos) {
        ctx.fillRect(frag.x, frag.y, frag.tamanho, frag.tamanho);
    }

    requestAnimationFrame(() => {
        atualizar();
        desenhar();
    });
}

