import { Component, computed, proxy, signal, t, useEffect, useProps } from "@odoo/owl";
import { useHotkey } from "@web/core/hotkeys/hotkey_hook";
import { normalize } from "@web/core/l10n/utils/normalize";
import { useActiveElement } from "@web/core/ui/ui_plugin";
import { useAutofocus, useService } from "@web/core/utils/hooks";

const MAX_RESULTADOS = 50;

const accionesProps = {
    getHref: t.function(),
    isDisponible: t.function(),
    onSeleccionar: t.function(),
};

/** Contenido del menú lateral. Solo está montado mientras el menú está abierto. */
export class MenuLateralPanel extends Component {
    static template = "bm_menu_lateral.Panel";
    props = useProps({ ...accionesProps, onCerrar: t.function() });
    root = signal.ref();
    campoBusqueda = signal.ref();
    busqueda = signal("", { type: t.string() });
    seleccion = signal(0, { type: t.number() });
    resultados = computed(() => this.buscar(this.busqueda()));

    setup() {
        this.menuService = useService("menu");
        this.menuLateral = useService("menu_lateral");
        this.appActual = this.menuService.getCurrentApp();
        // El orden se calcula al abrir, para que nada se mueva mientras se usa el menú.
        this.apps = this.menuLateral.ordenar(
            this.menuService.getApps().map((app) => this.menuService.getMenuAsTree(app.id))
        );
        this.expandidos = proxy(this.appActual ? { [this.appActual.id]: true } : {});
        this.indice = this.crearIndice(this.apps);
        useAutofocus({ ref: this.campoBusqueda });
        useActiveElement(this.root);
        // Escape borra primero la búsqueda y, si ya está vacía, cierra el menú.
        useHotkey(
            "escape",
            () => (this.busqueda() ? this.limpiarBusqueda() : this.props.onCerrar()),
            { bypassEditableProtection: true }
        );
        useEffect(() => {
            const id = this.getIdResultado(this.seleccion());
            this.root()?.querySelector(`#${id}`)?.scrollIntoView({ block: "nearest" });
        });
    }

    /**
     * Igual que en la barra de Odoo: un submenú con hijos es solo un grupo
     * desplegable, aunque tenga una acción asociada.
     */
    esEnlace(menu) {
        return Boolean(menu.actionID) && (menu.id === menu.appID || !menu.childrenTree.length);
    }

    /** Lista plana de los menús que abren algo, con la ruta de sus menús superiores. */
    crearIndice(nodos, app = null, ruta = []) {
        return nodos.flatMap(({ menu, hijos }) => {
            const appMenu = app || menu;
            const propio = {
                menu,
                app: appMenu,
                ruta: ruta.join(" / "),
                nombre: normalize(menu.name),
                texto: normalize([...ruta, menu.name].join(" ")),
            };
            return [
                ...(this.esEnlace(menu) ? [propio] : []),
                ...this.crearIndice(hijos, appMenu, [...ruta, menu.name]),
            ];
        });
    }

    /**
     * Cada palabra debe aparecer en el nombre o en la ruta. Primero van los que
     * coinciden mejor en el nombre y, entre iguales, los más usados.
     */
    buscar(busqueda) {
        const termino = normalize(busqueda).trim();
        if (!termino) {
            return [];
        }
        const palabras = termino.split(/\s+/);
        const getRango = ({ nombre }) => {
            if (nombre.startsWith(termino)) {
                return 0;
            }
            return palabras.every((palabra) => nombre.includes(palabra)) ? 1 : 2;
        };
        return this.indice
            .filter(({ texto }) => palabras.every((palabra) => texto.includes(palabra)))
            .map((item) => ({
                ...item,
                rango: getRango(item),
                clics: this.menuLateral.getClics(item.menu),
            }))
            .sort((a, b) => a.rango - b.rango || b.clics - a.clics)
            .slice(0, MAX_RESULTADOS);
    }

    getIdResultado(indice) {
        return `o_menu_lateral_resultado_${indice}`;
    }

    onEscribir(ev) {
        this.busqueda.set(ev.target.value);
        this.seleccion.set(0);
    }

    limpiarBusqueda() {
        this.busqueda.set("");
        this.seleccion.set(0);
        this.campoBusqueda()?.focus();
    }

    onTeclaBusqueda(ev) {
        const total = this.resultados().length;
        if (!total || ev.isComposing) {
            return;
        }
        if (ev.key === "ArrowDown") {
            this.seleccion.set((this.seleccion() + 1) % total);
        } else if (ev.key === "ArrowUp") {
            this.seleccion.set((this.seleccion() - 1 + total) % total);
        } else if (ev.key === "Enter") {
            this.onClicMenu(this.resultados()[this.seleccion()].menu);
        } else {
            return;
        }
        ev.preventDefault();
    }

    getIcono(app) {
        const [icono, color] = (app.webIcon || "").split(",");
        return { icono, estilo: `color: ${color}` };
    }

    alternar(menu) {
        this.expandidos[menu.id] = !this.expandidos[menu.id];
    }

    onClicMenu(menu) {
        if (!this.esEnlace(menu)) {
            this.alternar(menu);
            return;
        }
        this.props.onCerrar();
        this.props.onSeleccionar(menu);
    }
}

/** Botón de menú de inicio que abre y cierra el menú lateral. */
export class MenuLateral extends Component {
    static template = "bm_menu_lateral.MenuLateral";
    static components = { MenuLateralPanel };
    props = useProps(accionesProps);

    setup() {
        this.state = proxy({ abierto: false });
    }

    alternar() {
        this.state.abierto = !this.state.abierto;
    }

    cerrar() {
        this.state.abierto = false;
    }
}
