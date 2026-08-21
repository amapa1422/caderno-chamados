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
    addDoc,
    doc,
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
// CONFIGURAÇÃO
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

    "vinicius.barbosa@letelecom.com.br": "Vinícius",

    "pedro.manoel@letelecom.com.br": "Pedro",

    "luiz.mantovi@letelecom.com.br": "Luiz",

    "kaique.santana@letelecom.com.br": "Kaique"

};

function obterNomeUsuario(email) {

    if (!email) {
        return "Não identificado";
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
    );

}

function obterResponsavel(chamado) {

    return (
        chamado?.responsavel
        ||
        "Sem responsÃ¡vel"
    );

}

const TEXTO_SEM_RESPONSAVEL =
    "Sem respons\u00E1vel";

function obterResponsavelSeguro(chamado) {

    return (
        chamado?.responsavel
        ||
        TEXTO_SEM_RESPONSAVEL
    );

}

function gerarChamadoHTMLFinal(
    chamado
) {

    const cliente =
        escaparHTML(
            chamado.cliente
        );

    const abertoPor =
        escaparHTML(
            obterAbertoPor(
                chamado
            )
        );

    const responsavel =
        escaparHTML(
            obterResponsavelSeguro(
                chamado
            )
        );

    let nomeCliente =
        cliente;


    if (
        chamado.status ===
        "concluido"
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


    if (
        chamado.status ===
        "aberto"
    ) {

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


    if (
        chamado.status ===
        "andamento"
    ) {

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

                <span>
                    Aberto por
                </span>

                <strong>
                    ${abertoPor}
                </strong>

            </div>


            <div class="info-pessoa">

                <span>
                    Respons&#225;vel
                </span>

                <strong>
                    ${responsavel}
                </strong>

            </div>

        </div>


        <div class="acoes">
            ${botoes}
        </div>
    `;

}

// ======================================================
// INICIALIZAR
// ======================================================

const firebaseApp = initializeApp(firebaseConfig);

const auth = getAuth(firebaseApp);

const db = getFirestore(firebaseApp);


// ======================================================
// VARIÁVEIS
// ======================================================

let chamadosHoje = [];

let chamadoSelecionadoId = null;

let pararEscuta = null;


// ======================================================
// ELEMENTOS
// ======================================================

const telaLogin = document.getElementById("telaLogin");

const sistema = document.getElementById("app");

const formLogin = document.getElementById("formLogin");

const emailInput = document.getElementById("email");

const senhaInput = document.getElementById("senha");

const erroLogin = document.getElementById("erroLogin");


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
// ESTADO DO LOGIN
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
        ).innerText =
            usuario.email;

        mostrarData();

        iniciarChamadosTempoReal();

    }

    else {

        if (pararEscuta) {

            pararEscuta();

            pararEscuta = null;

        }

        sistema.classList.add("oculto");

        telaLogin.classList.remove("oculto");

    }

});


// ======================================================
// SAIR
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
// DATA DE HOJE
// ======================================================

function obterDataHoje() {

    const hoje = new Date();

    const ano =
        hoje.getFullYear();

    const mes =
        String(
            hoje.getMonth() + 1
        ).padStart(2, "0");

    const dia =
        String(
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
        +
        data.slice(1);

    document.getElementById(
        "dataAtual"
    ).innerText =
        data;

}

function gerarChamadoHTMLCorrigido(
    chamado
) {

    const cliente =
        escaparHTML(
            chamado.cliente
        );

    const abertoPor =
        escaparHTML(
            obterAbertoPor(
                chamado
            )
        );

    const responsavel =
        escaparHTML(
            obterResponsavel(
                chamado
            )
        );

    let nomeCliente =
        cliente;


    if (
        chamado.status ===
        "concluido"
    ) {

        nomeCliente =
            `
            <span class="check">
                âœ“
            </span>
            ${cliente}
            `;

    }


    let botoes = "";


    if (
        chamado.status ===
        "aberto"
    ) {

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


    if (
        chamado.status ===
        "andamento"
    ) {

        botoes +=
            `
            <button
                class="btn-concluir"
                data-acao="concluir"
                data-id="${chamado.id}"
            >
                âœ“ Concluir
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

                <span>
                    Aberto por
                </span>

                <strong>
                    ${abertoPor}
                </strong>

            </div>


            <div class="info-pessoa">

                <span>
                    ResponsÃ¡vel
                </span>

                <strong>
                    ${responsavel}
                </strong>

            </div>

        </div>


        <div class="acoes">
            ${botoes}
        </div>
    `;

}

// ======================================================
// TEMPO REAL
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
            collection(
                db,
                "chamados"
            ),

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
                        (documento) => {

                            return {
                                id: documento.id,
                                ...documento.data()
                            };

                        }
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


// ======================================================
// ADICIONAR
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

            if (
                event.key === "Enter"
            ) {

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

        await addDoc(

            collection(
                db,
                "chamados"
            ),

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

                criadoPor:
                    emailUsuario
            }

        );

        input.value = "";

        input.focus();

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
// ASSUMIR
// ======================================================

function abrirModalResponsavel(id) {

    const chamado =
        chamadosHoje.find(
            chamado =>
                chamado.id === id
        );

    if (!chamado) {

        return;

    }

    chamadoSelecionadoId =
        id;

    document.getElementById(
        "clienteModal"
    ).innerText =
        chamado.cliente;

    document.getElementById(
        "responsavel"
    ).value =
        "";

    document.getElementById(
        "modalResponsavel"
    ).classList.add(
        "ativo"
    );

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
            "Selecione um responsável."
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
                responsavel:
                    responsavel,

                status:
                    "andamento",

                assumidoEm:
                    serverTimestamp(),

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
// CONCLUIR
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
                status:
                    "concluido",

                concluidoEm:
                    serverTimestamp(),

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


// ======================================================
// EXCLUIR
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
// RENDERIZAR
// ======================================================

function renderizar() {

    const abertos =
        chamadosHoje.filter(
            chamado =>
                chamado.status ===
                "aberto"
        );

    const andamento =
        chamadosHoje.filter(
            chamado =>
                chamado.status ===
                "andamento"
        );

    const concluidos =
        chamadosHoje.filter(
            chamado =>
                chamado.status ===
                "concluido"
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


// ======================================================
// LISTA
// ======================================================

function renderizarLista(
    elementoId,
    lista
) {

    const elemento =
        document.getElementById(
            elementoId
        );

    elemento.innerHTML = "";

    if (
        lista.length === 0
    ) {

        elemento.innerHTML =
            `
            <div class="vazio">
                Nenhum chamado nesta situação.
            </div>
            `;

        return;

    }

    lista.forEach(
        (chamado) => {

            const div =
                document.createElement(
                    "div"
                );

            div.className =
                "chamado";

            if (
                chamado.status ===
                "concluido"
            ) {

                div.classList.add(
                    "concluido-item"
                );

            }

            div.innerHTML =
                gerarChamadoHTMLFinal(
                    chamado
                );

            elemento.appendChild(
                div
            );

        }
    );

    configurarBotoes();

}


// ======================================================
// HTML DOS CHAMADOS
// ======================================================

function gerarChamadoHTML(
    chamado
) {

    const cliente =
        escaparHTML(
            chamado.cliente
        );

    const responsavel =
        escaparHTML(
            chamado.responsavel
            ||
            "Sem responsável"
        );
    const abertoPor =
    escaparHTML(

        chamado.abertoPor
        ||

        obterNomeUsuario(
            chamado.criadoPor
        )

    );    

    let nomeCliente =
        cliente;


    if (
        chamado.status ===
        "concluido"
    ) {

        nomeCliente =
            `
            <span class="check">
                ✓
            </span>
            ${cliente}
            `;

    }


    let botoes = "";


    if (
        chamado.status ===
        "aberto"
    ) {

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


    if (
        chamado.status ===
        "andamento"
    ) {

        botoes +=
            `
            <button
                class="btn-concluir"
                data-acao="concluir"
                data-id="${chamado.id}"
            >
                ✓ Concluir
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

                <span>
                    Aberto por
                </span>

                <strong>
                    ${abertoPor}
                </strong>

            </div>


        <div class="acoes">
            ${botoes}
        </div>
    `;

}


// ======================================================
// BOTÕES DINÂMICOS
// ======================================================

function configurarBotoes() {

    document
        .querySelectorAll(
            "[data-acao]"
        )
        .forEach(
            botao => {

                botao.addEventListener(
                    "click",
                    async () => {

                        const id =
                            botao.dataset.id;

                        const acao =
                            botao.dataset.acao;


                        if (
                            acao === "assumir"
                        ) {

                            abrirModalResponsavel(
                                id
                            );

                        }


                        if (
                            acao === "concluir"
                        ) {

                            await concluirChamado(
                                id
                            );

                        }


                        if (
                            acao === "excluir"
                        ) {

                            await excluirChamado(
                                id
                            );

                        }

                    }
                );

            }
        );

}


// ======================================================
// CONTADORES
// ======================================================

function atualizarContadores(
    abertos,
    andamento,
    concluidos
) {

    document.getElementById(
        "totalChamados"
    ).innerText =
        chamadosHoje.length;


    document.getElementById(
        "totalAbertos"
    ).innerText =
        abertos.length;


    document.getElementById(
        "totalAndamento"
    ).innerText =
        andamento.length;


    document.getElementById(
        "totalConcluidos"
    ).innerText =
        concluidos.length;


    document.getElementById(
        "contadorAbertos"
    ).innerText =
        abertos.length;


    document.getElementById(
        "contadorAndamento"
    ).innerText =
        andamento.length;


    document.getElementById(
        "contadorConcluidos"
    ).innerText =
        concluidos.length;

}


// ======================================================
// MODAL RESPONSÁVEL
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
    ).classList.remove(
        "ativo"
    );

    chamadoSelecionadoId = null;

}


// ======================================================
// HISTÓRICO
// ======================================================

document
    .getElementById(
        "btnHistorico"
    )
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

    modal.classList.add(
        "ativo"
    );


    const lista =
        document.getElementById(
            "listaHistorico"
        );

    lista.innerHTML =
        `
        <div class="vazio">
            Carregando histórico...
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
                documento => ({
                    id: documento.id,
                    ...documento.data()
                })
            );


        mostrarDiasHistorico(
            chamados
        );

    }

    catch (erro) {

        console.error(
            "ERRO HISTÓRICO:",
            erro
        );

        lista.innerHTML =
            `
            <div class="vazio">
                Erro ao carregar histórico.
            </div>
            `;

    }

}


function mostrarDiasHistorico(
    chamados
) {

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
                        chamado =>
                            chamado.data
                    )
                    .filter(Boolean)
            )
        ]
        .sort()
        .reverse();


    lista.innerHTML = "";


    if (
        datas.length === 0
    ) {

        lista.innerHTML =
            `
            <div class="vazio">
                Nenhum histórico.
            </div>
            `;

        return;

    }


    datas.forEach(
        data => {

            const chamadosDia =
                chamados.filter(
                    chamado =>
                        chamado.data === data
                );


            const concluidos =
                chamadosDia.filter(
                    chamado =>
                        chamado.status ===
                        "concluido"
                ).length;


            const div =
                document.createElement(
                    "div"
                );


            div.className =
                "dia-historico";


            div.innerHTML =
                `
                <strong>
                    ${formatarData(data)}
                </strong>

                <span>
                    ${chamadosDia.length}
                    chamados •
                    ${concluidos}
                    concluídos
                </span>
                `;


            div.addEventListener(
                "click",
                () => {

                    mostrarChamadosHistoricoFinal(
                        data,
                        chamadosDia
                    );

                }
            );


            lista.appendChild(
                div
            );

        }
    );

}

function gerarHistoricoChamadoHTML(
    chamado
) {

    const abertoPor =
        escaparHTML(
            obterAbertoPor(
                chamado
            )
        );

    const responsavel =
        escaparHTML(
            obterResponsavel(
                chamado
            )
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
                    <span>
                        Aberto por:
                    </span>
                    <strong>
                        ${abertoPor}
                    </strong>
                </div>

                <div class="historico-info">
                    <span>
                        ResponsÃ¡vel:
                    </span>
                    <strong>
                        ${responsavel}
                    </strong>
                </div>

            </div>

        </div>
    `;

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


    chamados.forEach(
        chamado => {

            html +=
                `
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


                    <div>
                        ${escaparHTML(
                            chamado.responsavel
                            ||
                            "Sem responsável"
                        )}
                    </div>

                </div>
                `;

        }
    );


    detalhe.innerHTML = html;

}

function mostrarChamadosHistoricoCorrigido(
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


    chamados.forEach(
        chamado => {

            html +=
                gerarHistoricoChamadoHTML(
                    chamado
                );

        }
    );


    detalhe.innerHTML = html;

}

function gerarHistoricoChamadoHTMLFinal(
    chamado
) {

    const abertoPor =
        escaparHTML(
            obterAbertoPor(
                chamado
            )
        );

    const responsavel =
        escaparHTML(
            obterResponsavelSeguro(
                chamado
            )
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
                    <span>
                        Aberto por:
                    </span>
                    <strong>
                        ${abertoPor}
                    </strong>
                </div>

                <div class="historico-info">
                    <span>
                        Respons&#225;vel:
                    </span>
                    <strong>
                        ${responsavel}
                    </strong>
                </div>

            </div>

        </div>
    `;

}

function mostrarChamadosHistoricoFinal(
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


    chamados.forEach(
        chamado => {

            html +=
                gerarHistoricoChamadoHTMLFinal(
                    chamado
                );

        }
    );


    detalhe.innerHTML = html;

}


function fecharHistorico() {

    document.getElementById(
        "modalHistorico"
    ).classList.remove(
        "ativo"
    );

}


// ======================================================
// AUXILIARES
// ======================================================

function ordenarChamados(a, b) {

    const aTempo =
        a.criadoEm?.toMillis?.()
        || 0;

    const bTempo =
        b.criadoEm?.toMillis?.()
        || 0;

    return aTempo - bTempo;

}


function formatarHora(timestamp) {

    if (
        !timestamp ||
        !timestamp.toDate
    ) {

        return "--:--";

    }


    return timestamp
        .toDate()
        .toLocaleTimeString(
            "pt-BR",
            {
                hour: "2-digit",
                minute: "2-digit"
            }
        );

}


function textoHorarios(chamado) {

    let texto =
        `Aberto às ${formatarHora(
            chamado.criadoEm
        )}`;


    if (
        chamado.assumidoEm
    ) {

        texto +=
            ` • Assumido às ${formatarHora(
                chamado.assumidoEm
            )}`;

    }


    if (
        chamado.concluidoEm
    ) {

        texto +=
            ` • Concluído às ${formatarHora(
                chamado.concluidoEm
            )}`;

    }


    return texto;

}


function formatarData(data) {

    const partes =
        data.split("-");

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

        return "Concluído";

    }

    return status;

}


function escaparHTML(texto = "") {

    const div =
        document.createElement(
            "div"
        );

    div.textContent = texto;

    return div.innerHTML;

}
