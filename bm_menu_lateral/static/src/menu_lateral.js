import { Component, proxy, signal, t, useProps } from "@odoo/owl";
import { useHotkey } from "@web/core/hotkeys/hotkey_hook";
import { useActiveElement } from "@web/core/ui/ui_plugin";
import { useService } from "@web/core/utils/hooks";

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

    setup() {
        this.menuService = useService("menu");
        const menuLateral = useService("menu_lateral");
        this.appActual = this.menuService.getCurrentApp();
        // El orden se calcula al abrir, para que nada se mueva mientras se usa el menú.
        this.apps = menuLateral.ordenar(
            this.menuService.getApps().map((app) => this.menuService.getMenuAsTree(app.id))
        );
        this.expandidos = proxy(this.appActual ? { [this.appActual.id]: true } : {});
        useActiveElement(this.root);
        useHotkey("escape", () => this.props.onCerrar());
    }

    getIcono(app) {
        const [icono, color] = (app.webIcon || "").split(",");
        return { icono, estilo: `color: ${color}` };
    }

    alternar(menu) {
        this.expandidos[menu.id] = !this.expandidos[menu.id];
    }

    onClicMenu(menu) {
        if (!menu.actionID) {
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
