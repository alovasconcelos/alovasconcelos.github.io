// Menu móvel
const botaoMenu = document.querySelector('.menu-botao');
const menu = document.getElementById('menu');
const alternarMenu = (aberto) => {
    menu.classList.toggle('aberto', aberto);
    botaoMenu.setAttribute('aria-expanded', aberto);
};
botaoMenu.addEventListener('click', () => alternarMenu(!menu.classList.contains('aberto')));
menu.addEventListener('click', (e) => e.target.closest('a') && alternarMenu(false));
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('aberto')) {
        alternarMenu(false);
        botaoMenu.focus();
    }
});

// Destaca no menu a seção visível
const observador = new IntersectionObserver((entradas) => {
    for (const { isIntersecting, target } of entradas) {
        const link = menu.querySelector(`a[href$="#${target.id}"]`);
        if (isIntersecting) link?.setAttribute('aria-current', 'true');
        else link?.removeAttribute('aria-current');
    }
}, { rootMargin: '-45% 0px -54% 0px' });
document.querySelectorAll('section[id]').forEach((s) => observador.observe(s));

// Invaders
const tela = document.getElementById('invaders');
if (tela) iniciarInvaders(tela);

function iniciarInvaders(tela) {
    const L = 640, A = 400, COLUNAS = 9, LINHAS = 4;
    const ctx = tela.getContext('2d');
    const escala = Math.min(window.devicePixelRatio || 1, 2);
    tela.width = L * escala;
    tela.height = A * escala;
    ctx.scale(escala, escala);

    const botao = document.getElementById('jogar');
    const toque = document.querySelector('.toque');
    const teclas = new Set();
    const usadas = ['ArrowLeft', 'ArrowRight', ' '];
    const cores = ['#ffe83d', '#5fe3e3', '#ffffff', '#5fe3e3'];
    let e, quadro = 0, anterior = 0, jogando = false;
    let recorde = 0;
    try { recorde = Number(localStorage.getItem('invaders-recorde')) || 0; } catch { /* sem armazenamento */ }

    const novaOnda = (nivel) => {
        const inimigos = [];
        for (let l = 0; l < LINHAS; l++) for (let c = 0; c < COLUNAS; c++) inimigos.push({ x: 60 + c * 54, y: 64 + l * 32, l });
        return { inimigos, nivel, direcao: 1, tiros: [], bombas: [] };
    };
    const zerar = () => { e = { ...novaOnda(1), x: L / 2, pontos: 0, vidas: 3, recarga: 0, invencivel: 0 }; };

    const texto = (s, x, y, cor, tamanho = 24, alinhar = 'center') => {
        ctx.font = `${tamanho}px VT323, monospace`;
        ctx.textAlign = alinhar;
        ctx.fillStyle = cor;
        ctx.fillText(s, x, y);
    };

    function desenhar(mensagem, detalhe) {
        ctx.fillStyle = '#0b0b17';
        ctx.fillRect(0, 0, L, A);
        texto(`Pontos ${String(e.pontos).padStart(5, '0')}`, 12, 22, '#fff', 22, 'left');
        texto(`Nível ${e.nivel}  Vidas ${e.vidas}`, L / 2, 22, '#fff', 22);
        texto(`Recorde ${String(recorde).padStart(5, '0')}`, L - 12, 22, '#fff', 22, 'right');
        const abre = Math.floor(performance.now() / 450) % 2 && jogando;
        for (const i of e.inimigos) texto(abre ? '<O>' : '>O<', i.x, i.y, cores[i.l], 28);
        for (const t of e.tiros) texto('|', t.x, t.y, '#ffe83d');
        for (const b of e.bombas) texto('*', b.x, b.y, '#ff7a7a');
        if (e.invencivel <= 0 || Math.floor(e.invencivel * 10) % 2) texto('/_^_\\', e.x, A - 14, '#fff', 28);
        if (mensagem) {
            ctx.fillStyle = '#1010b0';
            ctx.fillRect(L / 2 - 170, 210, 340, 90);
            texto(mensagem, L / 2, 250, '#ffe83d', 40);
            texto(detalhe, L / 2, 280, '#fff', 22);
        }
    }

    function atualizar(dt) {
        const movimento = teclas.has('ArrowRight') - teclas.has('ArrowLeft');
        e.x = Math.max(30, Math.min(L - 30, e.x + movimento * 300 * dt));
        e.recarga -= dt;
        e.invencivel -= dt;
        if (teclas.has(' ') && e.recarga <= 0) {
            e.tiros.push({ x: e.x, y: A - 36 });
            e.recarga = 0.38;
        }

        const total = LINHAS * COLUNAS;
        const velocidade = (24 + e.nivel * 10) * (1 + 2.2 * (1 - e.inimigos.length / total));
        let virar = false;
        for (const i of e.inimigos) {
            i.x += e.direcao * velocidade * dt;
            if ((i.x > L - 24 && e.direcao > 0) || (i.x < 24 && e.direcao < 0)) virar = true;
        }
        if (virar) {
            e.direcao *= -1;
            for (const i of e.inimigos) i.y += 14;
        }

        if (e.inimigos.length && Math.random() < (0.5 + e.nivel * 0.25) * dt) {
            const i = e.inimigos[Math.floor(Math.random() * e.inimigos.length)];
            e.bombas.push({ x: i.x, y: i.y + 12 });
        }

        for (const t of e.tiros) {
            t.y -= 420 * dt;
            const alvo = e.inimigos.findIndex((i) => Math.abs(i.x - t.x) < 19 && Math.abs(i.y - 8 - t.y) < 14);
            if (alvo >= 0) {
                e.pontos += (LINHAS - e.inimigos[alvo].l) * 10;
                e.inimigos.splice(alvo, 1);
                t.y = -99;
            }
        }
        e.tiros = e.tiros.filter((t) => t.y > 30);

        for (const b of e.bombas) {
            b.y += (130 + e.nivel * 15) * dt;
            if (e.invencivel <= 0 && b.y > A - 34 && b.y < A - 6 && Math.abs(b.x - e.x) < 24) {
                b.y = A + 99;
                e.vidas--;
                e.invencivel = 1.6;
            }
        }
        e.bombas = e.bombas.filter((b) => b.y < A);

        if (!e.inimigos.length) Object.assign(e, novaOnda(e.nivel + 1));
        return e.vidas > 0 && !e.inimigos.some((i) => i.y > A - 44);
    }

    function laco(agora) {
        const dt = Math.min((agora - anterior) / 1000, 0.05);
        anterior = agora;
        if (!atualizar(dt)) return encerrar('Fim de jogo');
        desenhar();
        quadro = requestAnimationFrame(laco);
    }

    function encerrar(mensagem) {
        jogando = false;
        cancelAnimationFrame(quadro);
        teclas.clear();
        if (e.pontos > recorde) {
            recorde = e.pontos;
            try { localStorage.setItem('invaders-recorde', recorde); } catch { /* sem armazenamento */ }
        }
        desenhar(mensagem, `${e.pontos} pontos`);
        botao.textContent = 'Jogar de novo';
    }

    botao.addEventListener('click', () => {
        cancelAnimationFrame(quadro);
        teclas.clear();
        zerar();
        jogando = true;
        botao.textContent = 'Recomeçar';
        tela.focus({ preventScroll: true });
        anterior = performance.now();
        quadro = requestAnimationFrame(laco);
    });
    // As teclas só são capturadas com o foco no jogo, para não travar a rolagem da página.
    tela.addEventListener('keydown', (ev) => {
        if (!jogando) return;
        if (ev.key === 'Escape') return encerrar('Encerrado');
        if (usadas.includes(ev.key)) { ev.preventDefault(); teclas.add(ev.key); }
    });
    tela.addEventListener('keyup', (ev) => teclas.delete(ev.key));
    tela.addEventListener('blur', () => teclas.clear());
    document.addEventListener('visibilitychange', () => document.hidden && jogando && encerrar('Encerrado'));

    if (matchMedia('(pointer: coarse)').matches) {
        toque.hidden = false;
        document.querySelector('.dica').hidden = true;
        for (const b of toque.children) {
            b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); teclas.add(b.dataset.tecla); });
            for (const fim of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(fim, () => teclas.delete(b.dataset.tecla));
        }
    }

    zerar();
    const abertura = () => desenhar('INVADERS', 'Clique em Jogar');
    abertura();
    document.fonts.load('24px VT323').then(() => jogando || abertura());
}
