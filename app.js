// ======================================================
// FIREBASE
// ======================================================

import { initializeApp }
from "https://www.gstatic.com/firebasejs/12.17.0/firebase-app.js";

import {
    getAuth,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
}
from "https://www.gstatic.com/firebasejs/12.17.0/firebase-auth.js";

import {
    getFirestore,
    collection,
    doc,
    setDoc,
    updateDoc,
    deleteDoc,
    onSnapshot,
    query,
    where,
    serverTimestamp,
    getDocs
}
from "https://www.gstatic.com/firebasejs/12.17.0/firebase-firestore.js";


// ======================================================
// CONFIG
// ======================================================

const firebaseConfig = {
    apiKey: "AIzaSyC9CWkC9FNL7C3pneDBvINqmXBKRQMkcT4",
    authDomain: "caderno-chamados.firebaseapp.com",
    projectId: "caderno-chamados",
    storageBucket: "caderno-chamados.firebasestorage.app",
    messagingSenderId: "889728179193",
    appId: "1:889728179193:web:b720f7270e4b7d60893b28"
};

const NOMES_USUARIOS = {
    "felipelobato142228@gmail.com": "Felipe",
    "vinicius.barbosa@letelecom.com.br": "Vin\u00EDcius",
    "pedro.manoel@letelecom.com.br": "Pedro",
    "luiz.mantovi@letelecom.com.br": "Luiz",
    "kaique.santana@letelecom.com.br": "Kaique"
};

const TEMPO_ALERTA_MINUTOS = 30;
const TEMPO_ALERTA_MS =
    TEMPO_ALERTA_MINUTOS * 60 * 1000;
const INTERVALO_VERIFICACAO_MS =
    30 * 1000;
const TEXTO_SEM_RESPONSAVEL = "Sem respons\u00E1vel";
const CHAVE_TEMA = "temaCadernoChamados";
const TEMA_PADRAO = "tea-rose";
const TEMAS = [
    {
        id: "tea-rose",
        nome: "Tea Rose",
        descricao: "Rosa queimado elegante",
        cores: ["#DC7178", "#241B1D", "#34292C", "#F7F2F3"]
    },
    {
        id: "crimson",
        nome: "Crimson",
        descricao: "Vermelho elegante e profundo",
        cores: ["#D9555F", "#1A1415", "#39272A", "#F7F1F2"]
    },
    {
        id: "midnight-blue",
        nome: "Midnight Blue",
        descricao: "Azul escuro confortavel",
        cores: ["#4E8DE8", "#131A23", "#29384A", "#EEF4FC"]
    },
    {
        id: "amber",
        nome: "Amber",
        descricao: "Ambar quente e discreto",
        cores: ["#D9A441", "#1A1812", "#393324", "#F6F3E9"]
    },
    {
        id: "blackout",
        nome: "Blackout",
        descricao: "Minimalista e extremamente escuro",
        cores: ["#E5E5E5", "#0C0C0C", "#252525", "#F3F3F3"]
    },
    {
        id: "emerald",
        nome: "Emerald",
        descricao: "Verde profissional e suave",
        cores: ["#4DAF79", "#121B17", "#293B33", "#EFF7F3"]
    },
    {
        id: "amethyst",
        nome: "Amethyst",
        descricao: "Roxo elegante com base noturna",
        cores: ["#936DD6", "#17131D", "#352A43", "#F5F0FA"]
    },
    {
        id: "rose-night",
        nome: "Rose Night",
        descricao: "Versao noturna profunda",
        cores: ["#DC7178", "#924B50", "#241213", "#F6EFF0"]
    },
    {
        id: "dusty-rose",
        nome: "Dusty Rose",
        descricao: "Neutro corporativo quente",
        cores: ["#CC7D84", "#2A2326", "#58494D", "#F1EBEC"]
    },
    {
        id: "soft-blush",
        nome: "Soft Blush",
        descricao: "Claro e confortavel",
        cores: ["#F7EFEF", "#EAD6D7", "#D86E76", "#362C2F"]
    },
    {
        id: "mauve-rose",
        nome: "Mauve Rose",
        descricao: "Mauve suave com rosado",
        cores: ["#CF7689", "#26212B", "#54485E", "#F4F0F5"]
    }
];


// ======================================================
// INIT
// ======================================================

const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);


// ======================================================
// STATE
// ======================================================

let chamadosHoje = [];
let chamadoSelecionadoId = null;
let pararEscuta = null;
let intervaloAtualizacao = null;

const criadosPendentes = new Map();


// ======================================================
// ELEMENTS
// ======================================================

const telaLogin = document.getElementById("telaLogin");
const sistema = document.getElementById("app");
const formLogin = document.getElementById("formLogin");
const emailInput = document.getElementById("email");
const senhaInput = document.getElementById("senha");
const erroLogin = document.getElementById("erroLogin");
const html = document.documentElement;
const btnTema = document.getElementById("btnTema");
const painelTemas = document.getElementById("painelTemas");
const backdropTema = document.getElementById("backdropTema");
const listaTemas = document.getElementById("listaTemas");
const btnFecharTemas = document.getElementById("btnFecharTemas");
const btnRestaurarTema = document.getElementById("btnRestaurarTema");

inicializarTemas();


// ======================================================
// THEMES
// ======================================================

function inicializarTemas() {

    renderizarOpcoesTema();
    aplicarTema(
        obterTemaSalvo(),
        {
            persistir: false
        }
    );

    btnTema.addEventListener(
        "click",
        alternarPainelTemas
    );

    btnFecharTemas.addEventListener(
        "click",
        fecharPainelTemas
    );

    backdropTema.addEventListener(
        "click",
        fecharPainelTemas
    );

    btnRestaurarTema.addEventListener(
        "click",
        () => {
            aplicarTema(TEMA_PADRAO);
        }
    );

    document.addEventListener(
        "keydown",
        (event) => {
            if (event.key === "Escape") {
                fecharPainelTemas();
            }
        }
    );

}

function renderizarOpcoesTema() {

    listaTemas.innerHTML = "";

    TEMAS.forEach((tema) => {

        const botao =
            document.createElement("button");

        botao.type = "button";
        botao.className = "tema-opcao";
        botao.dataset.theme = tema.id;
        botao.setAttribute(
            "aria-pressed",
            "false"
        );

        botao.innerHTML =
            `
            <span class="tema-opcao-conteudo">
                <strong>${tema.nome}</strong>
                <span class="tema-swatches">
                    ${tema.cores.map(
                        (cor) => `
                            <span style="background:${cor}"></span>
                        `
                    ).join("")}
                </span>
                <small>${tema.descricao}</small>
            </span>
            <span class="tema-indicador">&#10003;</span>
            `;

        botao.addEventListener(
            "click",
            () => {
                aplicarTema(tema.id);
            }
        );

        listaTemas.appendChild(botao);

    });

    sincronizarTemaSelecionado();

}

function obterTemaSalvo() {

    try {

        const temaSalvo =
            localStorage.getItem(
                CHAVE_TEMA
            );

        if (temaEhValido(temaSalvo)) {
            return temaSalvo;
        }

    }

    catch (erro) {

        console.warn(
            "Nao foi possivel acessar o localStorage do tema.",
            erro
        );

    }

    return (
        html.dataset.theme
        || TEMA_PADRAO
    );

}

function temaEhValido(temaId) {

    return TEMAS.some(
        (tema) => tema.id === temaId
    );

}

function aplicarTema(
    temaId,
    opcoes = {}
) {

    const {
        persistir = true
    } = opcoes;

    const temaFinal =
        temaEhValido(temaId)
        ? temaId
        : TEMA_PADRAO;

    html.dataset.theme = temaFinal;

    if (persistir) {

        try {

            localStorage.setItem(
                CHAVE_TEMA,
                temaFinal
            );

        }

        catch (erro) {

            console.warn(
                "Nao foi possivel salvar o tema escolhido.",
                erro
            );

        }

    }

    sincronizarTemaSelecionado();

}

function sincronizarTemaSelecionado() {

    const temaAtivo =
        html.dataset.theme
        || TEMA_PADRAO;

    listaTemas
        .querySelectorAll("[data-theme]")
        .forEach((botao) => {

            const ativo =
                botao.dataset.theme === temaAtivo;

            botao.classList.toggle(
                "ativo",
                ativo
            );

            botao.setAttribute(
                "aria-pressed",
                String(ativo)
            );

        });

}

function alternarPainelTemas() {

    if (
        painelTemas.classList.contains(
            "ativo"
        )
    ) {
        fecharPainelTemas();
        return;
    }

    abrirPainelTemas();

}

function abrirPainelTemas() {

    painelTemas.classList.add("ativo");
    backdropTema.classList.add("ativo");
    document.body.classList.add(
        "theme-panel-open"
    );

    painelTemas.setAttribute(
        "aria-hidden",
        "false"
    );

    btnTema.setAttribute(
        "aria-expanded",
        "true"
    );

}

function fecharPainelTemas() {

    painelTemas.classList.remove("ativo");
    backdropTema.classList.remove("ativo");
    document.body.classList.remove(
        "theme-panel-open"
    );

    painelTemas.setAttribute(
        "aria-hidden",
        "true"
    );

    btnTema.setAttribute(
        "aria-expanded",
        "false"
    );

}


// ======================================================
// LOGIN
// ======================================================

formLogin.addEventListener("submit", async (event) => {

    event.preventDefault();

    const email = emailInput.value.trim();
    const senha = senhaInput.value;

    erroLogin.style.color = "#999";
    erroLogin.innerText = "Entrando...";

    try {

        const credencial =
            await signInWithEmailAndPassword(
                auth,
                email,
                senha
            );

        console.log(
            "LOGIN REALIZADO:",
            credencial.user.email
        );

        erroLogin.innerText = "";

    }

    catch (erro) {

        console.error(
            "ERRO LOGIN:",
            erro
        );

        erroLogin.style.color = "#e25858";
        erroLogin.innerText =
            "Erro: " + erro.code;

    }

});


// ======================================================
// AUTH STATE
// ======================================================

onAuthStateChanged(auth, (usuario) => {

    console.log(
        "ESTADO AUTH:",
        usuario
    );

    if (usuario) {

        telaLogin.classList.add("oculto");
        sistema.classList.remove("oculto");

        document.getElementById(
            "usuarioEmail"
        ).innerText = usuario.email;

        mostrarData();
        iniciarAtualizacaoPeriodica();
        iniciarChamadosTempoReal();

        return;

    }

    pararAtualizacaoPeriodica();

    if (pararEscuta) {

        pararEscuta();
        pararEscuta = null;

    }

    chamadosHoje = [];
    chamadoSelecionadoId = null;
    criadosPendentes.clear();

    sistema.classList.add("oculto");
    telaLogin.classList.remove("oculto");

});


// ======================================================
// LOGOUT
// ======================================================

document
    .getElementById("btnSair")
    .addEventListener(
        "click",
        async () => {
            await signOut(auth);
        }
    );


// ======================================================
// DATE
// ======================================================

function obterDataHoje() {

    const hoje = new Date();
    const ano = hoje.getFullYear();
    const mes = String(
        hoje.getMonth() + 1
    ).padStart(2, "0");
    const dia = String(
        hoje.getDate()
    ).padStart(2, "0");

    return `${ano}-${mes}-${dia}`;

}

function mostrarData() {

    const hoje = new Date();

    let data =
        new Intl.DateTimeFormat(
            "pt-BR",
            {
                weekday: "long",
                day: "2-digit",
                month: "2-digit",
                year: "numeric"
            }
        ).format(hoje);

    data =
        data.charAt(0).toUpperCase()
        + data.slice(1);

    document.getElementById(
        "dataAtual"
    ).innerText = data;

}


// ======================================================
// REAL TIME
// ======================================================

function iniciarChamadosTempoReal() {

    console.log(
        "Iniciando Firestore..."
    );

    if (pararEscuta) {
        pararEscuta();
    }

    const consulta =
        query(
            collection(db, "chamados"),
            where(
                "data",
                "==",
                obterDataHoje()
            )
        );

    pararEscuta =
        onSnapshot(
            consulta,
            (snapshot) => {

                chamadosHoje =
                    snapshot.docs.map(
                        (documento) => ({
                            id: documento.id,
                            ...documento.data()
                        })
                    );

                limparPendenciasResolvidas(
                    chamadosHoje
                );

                chamadosHoje.sort(
                    ordenarChamados
                );

                console.log(
                    "CHAMADOS RECEBIDOS:",
                    chamadosHoje
                );

                renderizar();

            },
            (erro) => {

                console.error(
                    "ERRO FIRESTORE:",
                    erro
                );

                alert(
                    "Erro ao carregar Firestore: "
                    + erro.code
                );

            }
        );

}

function iniciarAtualizacaoPeriodica() {

    if (intervaloAtualizacao) {
        return;
    }

    intervaloAtualizacao =
        window.setInterval(
            () => {
                if (chamadosHoje.length > 0) {
                    renderizar();
                }
            },
            INTERVALO_VERIFICACAO_MS
        );

}

function pararAtualizacaoPeriodica() {

    if (!intervaloAtualizacao) {
        return;
    }

    window.clearInterval(
        intervaloAtualizacao
    );

    intervaloAtualizacao = null;

}


// ======================================================
// ADD
// ======================================================

document
    .getElementById("btnAdicionar")
    .addEventListener(
        "click",
        adicionarChamado
    );

document
    .getElementById("cliente")
    .addEventListener(
        "keydown",
        (event) => {
            if (event.key === "Enter") {
                adicionarChamado();
            }
        }
    );

async function adicionarChamado() {

    const input =
        document.getElementById(
            "cliente"
        );

    const cliente =
        input.value.trim();

    if (!cliente) {

        alert(
            "Digite o nome do cliente."
        );

        return;

    }

    try {

        const emailUsuario =
            auth.currentUser?.email
            || "";

        const referencia =
            doc(
                collection(
                    db,
                    "chamados"
                )
            );

        criadosPendentes.set(
            referencia.id,
            Date.now()
        );

        await setDoc(
            referencia,
            {
                cliente: cliente,
                responsavel: "",
                abertoPor:
                    obterNomeUsuario(
                        emailUsuario
                    ),
                status: "aberto",
                data: obterDataHoje(),
                criadoEm: serverTimestamp(),
                assumidoEm: null,
                concluidoEm: null,
                criadoPor: emailUsuario
            }
        );

        input.value = "";
        input.focus();

        renderizar();

    }

    catch (erro) {

        console.error(
            "ERRO AO CRIAR:",
            erro
        );

        alert(
            "Erro ao criar chamado: "
            + erro.code
        );

    }

}


// ======================================================
// ASSIGN
// ======================================================

function abrirModalResponsavel(id) {

    const chamado =
        chamadosHoje.find(
            (item) => item.id === id
        );

    if (!chamado) {
        return;
    }

    chamadoSelecionadoId = id;

    document.getElementById(
        "clienteModal"
    ).innerText = chamado.cliente;

    document.getElementById(
        "responsavel"
    ).value = "";

    document.getElementById(
        "modalResponsavel"
    ).classList.add("ativo");

}

document
    .getElementById(
        "btnConfirmarResponsavel"
    )
    .addEventListener(
        "click",
        assumirChamado
    );

async function assumirChamado() {

    const responsavel =
        document.getElementById(
            "responsavel"
        ).value;

    if (!responsavel) {

        alert(
            "Selecione um respons\u00E1vel."
        );

        return;

    }

    if (!chamadoSelecionadoId) {
        return;
    }

    try {

        await updateDoc(
            doc(
                db,
                "chamados",
                chamadoSelecionadoId
            ),
            {
                responsavel: responsavel,
                status: "andamento",
                assumidoEm: serverTimestamp(),
                assumidoPor:
                    auth.currentUser.email
            }
        );

        fecharModalResponsavel();

    }

    catch (erro) {

        console.error(
            "ERRO AO ASSUMIR:",
            erro
        );

        alert(
            "Erro ao assumir chamado: "
            + erro.code
        );

    }

}


// ======================================================
// COMPLETE
// ======================================================

async function concluirChamado(id) {

    try {

        await updateDoc(
            doc(
                db,
                "chamados",
                id
            ),
            {
                status: "concluido",
                concluidoEm: serverTimestamp(),
                concluidoPor:
                    auth.currentUser.email
            }
        );

    }

    catch (erro) {

        console.error(
            "ERRO AO CONCLUIR:",
            erro
        );

        alert(
            "Erro ao concluir chamado: "
            + erro.code
        );

    }

}

async function reabrirChamado(id) {

    const chamado =
        chamadosHoje.find(
            (item) => item.id === id
        );

    if (!chamado) {

        alert(
            "N\u00E3o foi poss\u00EDvel localizar o chamado para reabrir."
        );

        return;

    }

    const dadosAtualizados = {
        status: "andamento",
        concluidoEm: null,
        concluidoPor: null,
        reabertoEm: serverTimestamp(),
        reabertoPor:
            auth.currentUser?.email || "",
        reabertoPorNome:
            obterNomeUsuario(
                auth.currentUser?.email || ""
            )
    };

    if (chamado.concluidoEm) {
        dadosAtualizados.ultimaConclusaoEm =
            chamado.concluidoEm;
    }

    try {

        await updateDoc(
            doc(
                db,
                "chamados",
                id
            ),
            dadosAtualizados
        );

    }

    catch (erro) {

        console.error(
            "ERRO AO REABRIR:",
            erro
        );

        alert(
            "Erro ao reabrir chamado: "
            + erro.code
        );

    }

}


// ======================================================
// DELETE
// ======================================================

async function excluirChamado(id) {

    const confirmar =
        confirm(
            "Deseja realmente excluir este chamado?"
        );

    if (!confirmar) {
        return;
    }

    try {

        criadosPendentes.delete(id);

        await deleteDoc(
            doc(
                db,
                "chamados",
                id
            )
        );

    }

    catch (erro) {

        console.error(
            "ERRO AO EXCLUIR:",
            erro
        );

        alert(
            "Erro ao excluir chamado: "
            + erro.code
        );

    }

}


// ======================================================
// RENDER
// ======================================================

function renderizar() {

    const abertos =
        chamadosHoje.filter(
            (chamado) =>
                chamado.status === "aberto"
        );

    const andamento =
        chamadosHoje.filter(
            (chamado) =>
                chamado.status === "andamento"
        );

    const concluidos =
        chamadosHoje.filter(
            (chamado) =>
                chamado.status === "concluido"
        );

    renderizarLista(
        "listaAbertos",
        abertos
    );

    renderizarLista(
        "listaAndamento",
        andamento
    );

    renderizarLista(
        "listaConcluidos",
        concluidos
    );

    atualizarContadores(
        abertos,
        andamento,
        concluidos
    );

}

function renderizarLista(
    elementoId,
    lista
) {

    const elemento =
        document.getElementById(
            elementoId
        );

    elemento.innerHTML = "";

    if (lista.length === 0) {

        elemento.innerHTML =
            `
            <div class="vazio">
                Nenhum chamado nesta situa\u00E7\u00E3o.
            </div>
            `;

        return;

    }

    lista.forEach((chamado) => {

        const div =
            document.createElement("div");

        div.className = "chamado";

        if (
            chamado.status === "concluido"
        ) {
            div.classList.add(
                "concluido-item"
            );
        }

        if (chamadoEstaAtrasado(chamado)) {
            div.classList.add(
                "chamado-atrasado"
            );
        }

        div.innerHTML =
            gerarChamadoHTML(chamado);

        elemento.appendChild(div);

    });

    configurarBotoes();

}

function gerarChamadoHTML(chamado) {

    const cliente =
        escaparHTML(chamado.cliente);

    const abertoPor =
        escaparHTML(
            obterAbertoPor(chamado)
        );

    const responsavel =
        escaparHTML(
            obterResponsavel(chamado)
        );

    let nomeCliente = cliente;

    if (
        chamado.status === "concluido"
    ) {

        nomeCliente =
            `
            <span class="check">
                &#10003;
            </span>
            ${cliente}
            `;

    }

    let botoes = "";

    if (chamado.status === "aberto") {

        botoes +=
            `
            <button
                class="btn-assumir"
                data-acao="assumir"
                data-id="${chamado.id}"
            >
                Assumir
            </button>
            `;

    }

    if (chamado.status === "andamento") {

        botoes +=
            `
            <button
                class="btn-concluir"
                data-acao="concluir"
                data-id="${chamado.id}"
            >
                &#10003; Concluir
            </button>
            `;

    }

    if (chamado.status === "concluido") {

        botoes +=
            `
            <button
                class="btn-reabrir"
                data-acao="reabrir"
                data-id="${chamado.id}"
            >
                &#8635; Reabrir
            </button>
            `;

    }

    botoes +=
        `
        <button
            class="btn-excluir"
            data-acao="excluir"
            data-id="${chamado.id}"
        >
            Excluir
        </button>
        `;

    return `
        <div>

            <div class="cliente">
                ${nomeCliente}
            </div>

            <div class="horario">
                ${textoHorarios(chamado)}
            </div>

        </div>

        <div class="informacoes-chamado">

            <div class="info-pessoa">
                <span>Aberto por</span>
                <strong>${abertoPor}</strong>
            </div>

            <div class="info-pessoa">
                <span>Respons&#225;vel</span>
                <strong>${responsavel}</strong>
            </div>

        </div>

        <div class="acoes">
            ${botoes}
        </div>
    `;

}


// ======================================================
// DYNAMIC BUTTONS
// ======================================================

function configurarBotoes() {

    document
        .querySelectorAll("[data-acao]")
        .forEach((botao) => {

            botao.addEventListener(
                "click",
                async () => {

                    const id =
                        botao.dataset.id;

                    const acao =
                        botao.dataset.acao;

                    if (acao === "assumir") {
                        abrirModalResponsavel(id);
                    }

                    if (acao === "concluir") {
                        await concluirChamado(id);
                    }

                    if (acao === "reabrir") {
                        await reabrirChamado(id);
                    }

                    if (acao === "excluir") {
                        await excluirChamado(id);
                    }

                }
            );

        });

}


// ======================================================
// COUNTERS
// ======================================================

function atualizarContadores(
    abertos,
    andamento,
    concluidos
) {

    document.getElementById(
        "totalChamados"
    ).innerText = chamadosHoje.length;

    document.getElementById(
        "totalAbertos"
    ).innerText = abertos.length;

    document.getElementById(
        "totalAndamento"
    ).innerText = andamento.length;

    document.getElementById(
        "totalConcluidos"
    ).innerText = concluidos.length;

    document.getElementById(
        "contadorAbertos"
    ).innerText = abertos.length;

    document.getElementById(
        "contadorAndamento"
    ).innerText = andamento.length;

    document.getElementById(
        "contadorConcluidos"
    ).innerText = concluidos.length;

}


// ======================================================
// RESPONSIBLE MODAL
// ======================================================

document
    .getElementById(
        "btnFecharResponsavel"
    )
    .addEventListener(
        "click",
        fecharModalResponsavel
    );

function fecharModalResponsavel() {

    document.getElementById(
        "modalResponsavel"
    ).classList.remove("ativo");

    chamadoSelecionadoId = null;

}


// ======================================================
// HISTORY
// ======================================================

document
    .getElementById("btnHistorico")
    .addEventListener(
        "click",
        carregarHistorico
    );

document
    .getElementById(
        "btnFecharHistorico"
    )
    .addEventListener(
        "click",
        fecharHistorico
    );

async function carregarHistorico() {

    const modal =
        document.getElementById(
            "modalHistorico"
        );

    const lista =
        document.getElementById(
            "listaHistorico"
        );

    modal.classList.add("ativo");

    lista.innerHTML =
        `
        <div class="vazio">
            Carregando historico...
        </div>
        `;

    try {

        const snapshot =
            await getDocs(
                collection(
                    db,
                    "chamados"
                )
            );

        const chamados =
            snapshot.docs.map(
                (documento) => ({
                    id: documento.id,
                    ...documento.data()
                })
            );

        mostrarDiasHistorico(chamados);

    }

    catch (erro) {

        console.error(
            "ERRO HISTORICO:",
            erro
        );

        lista.innerHTML =
            `
            <div class="vazio">
                Erro ao carregar historico.
            </div>
            `;

    }

}

function mostrarDiasHistorico(chamados) {

    const lista =
        document.getElementById(
            "listaHistorico"
        );

    const detalhe =
        document.getElementById(
            "detalheHistorico"
        );

    detalhe.innerHTML = "";

    const datas =
        [
            ...new Set(
                chamados
                    .map(
                        (chamado) =>
                            chamado.data
                    )
                    .filter(Boolean)
            )
        ]
        .sort()
        .reverse();

    lista.innerHTML = "";

    if (datas.length === 0) {

        lista.innerHTML =
            `
            <div class="vazio">
                Nenhum historico.
            </div>
            `;

        return;

    }

    datas.forEach((data) => {

        const chamadosDia =
            chamados
                .filter(
                    (chamado) =>
                        chamado.data === data
                )
                .sort(ordenarChamados);

        const concluidos =
            chamadosDia.filter(
                (chamado) =>
                    chamado.status ===
                    "concluido"
            ).length;

        const div =
            document.createElement("div");

        div.className = "dia-historico";

        div.innerHTML =
            `
            <strong>
                ${formatarData(data)}
            </strong>

            <span>
                ${chamadosDia.length}
                chamados &bull;
                ${concluidos}
                concluidos
            </span>
            `;

        div.addEventListener(
            "click",
            () => {
                mostrarChamadosHistorico(
                    data,
                    chamadosDia
                );
            }
        );

        lista.appendChild(div);

    });

}

function mostrarChamadosHistorico(
    data,
    chamados
) {

    const detalhe =
        document.getElementById(
            "detalheHistorico"
        );

    let html =
        `
        <p class="modal-subtitulo">
            ${formatarData(data)}
        </p>
        `;

    chamados.forEach((chamado) => {
        html +=
            gerarHistoricoChamadoHTML(
                chamado
            );
    });

    detalhe.innerHTML = html;

}

function gerarHistoricoChamadoHTML(
    chamado
) {

    const abertoPor =
        escaparHTML(
            obterAbertoPor(chamado)
        );

    const responsavel =
        escaparHTML(
            obterResponsavel(chamado)
        );

    return `
        <div class="historico-chamado">

            <div>

                <strong>
                    ${escaparHTML(
                        chamado.cliente
                    )}
                </strong>

                <br>

                <span>
                    ${traduzirStatus(
                        chamado.status
                    )}
                </span>

            </div>

            <div class="historico-infos">

                <div class="historico-info">
                    <span>Aberto por:</span>
                    <strong>${abertoPor}</strong>
                </div>

                <div class="historico-info">
                    <span>Respons&#225;vel:</span>
                    <strong>${responsavel}</strong>
                </div>

            </div>

        </div>
    `;

}

function fecharHistorico() {

    document.getElementById(
        "modalHistorico"
    ).classList.remove("ativo");

}


// ======================================================
// HELPERS
// ======================================================

function obterNomeUsuario(email) {

    if (!email) {
        return "N\u00E3o identificado";
    }

    const emailNormalizado =
        email.toLowerCase().trim();

    if (NOMES_USUARIOS[emailNormalizado]) {
        return NOMES_USUARIOS[emailNormalizado];
    }

    return email.split("@")[0];

}

function obterAbertoPor(chamado) {

    return (
        chamado?.abertoPor
        ||
        obterNomeUsuario(
            chamado?.criadoPor
        )
        ||
        "N\u00E3o identificado"
    );

}

function obterResponsavel(chamado) {

    return (
        chamado?.responsavel
        ||
        TEXTO_SEM_RESPONSAVEL
    );

}

function limparPendenciasResolvidas(
    chamados
) {

    chamados.forEach((chamado) => {
        if (
            chamado.id
            &&
            obterTimestampMillis(
                chamado.criadoEm
            ) !== null
        ) {
            criadosPendentes.delete(
                chamado.id
            );
        }
    });

}

function obterTimestampMillis(
    timestamp
) {

    if (!timestamp) {
        return null;
    }

    if (
        typeof timestamp.toMillis
        === "function"
    ) {
        return timestamp.toMillis();
    }

    if (
        typeof timestamp.seconds
        === "number"
    ) {
        return (
            timestamp.seconds * 1000
        );
    }

    if (
        typeof timestamp._seconds
        === "number"
    ) {
        return (
            timestamp._seconds * 1000
        );
    }

    if (
        typeof timestamp.toDate
        === "function"
    ) {
        const dataConvertida =
            timestamp.toDate();

        if (
            dataConvertida instanceof Date
            &&
            !Number.isNaN(
                dataConvertida.getTime()
            )
        ) {
            return dataConvertida.getTime();
        }
    }

    if (
        timestamp instanceof Date
        &&
        !Number.isNaN(
            timestamp.getTime()
        )
    ) {
        return timestamp.getTime();
    }

    if (
        typeof timestamp === "number"
        &&
        Number.isFinite(timestamp)
    ) {
        return timestamp;
    }

    if (typeof timestamp === "string") {

        const dataConvertida =
            new Date(timestamp);

        if (
            !Number.isNaN(
                dataConvertida.getTime()
            )
        ) {
            return dataConvertida.getTime();
        }
    }

    return null;

}

function obterCriadoEmMillis(
    chamado
) {

    const timestampMs =
        obterTimestampMillis(
            chamado?.criadoEm
        );

    if (timestampMs !== null) {
        return timestampMs;
    }

    if (
        chamado?.id
        &&
        criadosPendentes.has(chamado.id)
    ) {
        return criadosPendentes.get(
            chamado.id
        );
    }

    return null;

}

function ordenarChamados(a, b) {

    const aTempo =
        obterCriadoEmMillis(a);

    const bTempo =
        obterCriadoEmMillis(b);

    if (aTempo === null && bTempo === null) {
        return 0;
    }

    if (aTempo === null) {
        return 1;
    }

    if (bTempo === null) {
        return -1;
    }

    return bTempo - aTempo;

}

function formatarHora(timestamp) {

    const timestampMs =
        obterTimestampMillis(timestamp);

    if (timestampMs === null) {
        return "--:--";
    }

    return new Date(timestampMs)
        .toLocaleTimeString(
            "pt-BR",
            {
                hour: "2-digit",
                minute: "2-digit"
            }
        );

}

function formatarTempoAberto(
    chamado
) {

    const criadoEmMs =
        obterCriadoEmMillis(chamado);

    if (criadoEmMs === null) {
        return "";
    }

    const diferencaMs =
        Math.max(
            0,
            Date.now() - criadoEmMs
        );

    const totalMinutos =
        Math.floor(
            diferencaMs / 60000
        );

    if (totalMinutos < 60) {
        return `h&#225; ${totalMinutos} min`;
    }

    const horas =
        Math.floor(
            totalMinutos / 60
        );

    const minutos =
        totalMinutos % 60;

    if (minutos === 0) {
        return `h&#225; ${horas}h`;
    }

    return `h&#225; ${horas}h ${minutos}min`;

}

function chamadoEstaAtrasado(
    chamado
) {

    if (chamado?.status !== "aberto") {
        return false;
    }

    const criadoEmMs =
        obterCriadoEmMillis(chamado);

    if (criadoEmMs === null) {
        return false;
    }

    const diferencaMs =
        Date.now() - criadoEmMs;

    return (
        diferencaMs
        >=
        TEMPO_ALERTA_MS
    );

}

function textoHorarios(chamado) {

    let texto =
        `Aberto \u00E0s ${formatarHora(
            chamado.criadoEm
        )}`;

    if (chamado.status === "aberto") {

        const tempoAberto =
            formatarTempoAberto(
                chamado
            );

        if (tempoAberto) {
            texto += ` &bull; ${tempoAberto}`;
        }

    }

    if (chamado.assumidoEm) {
        texto +=
            ` &bull; Assumido \u00E0s ${formatarHora(
                chamado.assumidoEm
            )}`;
    }

    if (
        chamado.reabertoEm
        && chamado.ultimaConclusaoEm
        && !chamado.concluidoEm
    ) {
        texto +=
            ` &bull; Conclu\u00EDdo \u00E0s ${formatarHora(
                chamado.ultimaConclusaoEm
            )}`;
    }

    if (chamado.reabertoEm) {
        texto +=
            ` &bull; Reaberto \u00E0s ${formatarHora(
                chamado.reabertoEm
            )}`;
    }

    if (chamado.concluidoEm) {
        texto +=
            ` &bull; Conclu\u00EDdo \u00E0s ${formatarHora(
                chamado.concluidoEm
            )}`;
    }

    return texto;

}

function formatarData(data) {

    const partes = data.split("-");
    return `${partes[2]}/${partes[1]}/${partes[0]}`;

}

function traduzirStatus(status) {

    if (status === "aberto") {
        return "Em aberto";
    }

    if (status === "andamento") {
        return "Em andamento";
    }

    if (status === "concluido") {
        return "Conclu\u00EDdo";
    }

    return status;

}

function escaparHTML(texto = "") {

    const div =
        document.createElement("div");

    div.textContent = texto;

    return div.innerHTML;

}
