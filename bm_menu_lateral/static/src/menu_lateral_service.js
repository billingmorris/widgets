import { registry } from "@web/core/registry";
import { session } from "@web/session";

/**
 * Guarda la configuración del menú lateral y los clics del usuario, y calcula
 * el orden de los elementos según la frecuencia de uso.
 */
export const menuLateralService = {
    dependencies: ["orm"],
    start(env, { orm }) {
        const config = session.menu_lateral || { activo: false, ordenar: false, clics: {} };
        const clics = { ...config.clics };

        /**
         * Peso de un menú: sus clics más los de todos sus descendientes. Así una
         * aplicación sube aunque el usuario solo haga clic en sus submenús.
         */
        function getPeso(menu, cache) {
            if (!cache.has(menu.id)) {
                const propio = clics[menu.id] || 0;
                cache.set(
                    menu.id,
                    menu.childrenTree.reduce((total, hijo) => total + getPeso(hijo, cache), propio)
                );
            }
            return cache.get(menu.id);
        }

        function ordenarArbol(menus, cache) {
            // `sort` es estable: con igual número de clics se conserva el orden de Odoo.
            const lista = config.ordenar
                ? [...menus].sort((a, b) => getPeso(b, cache) - getPeso(a, cache))
                : menus;
            return lista.map((menu) => ({
                menu,
                hijos: ordenarArbol(menu.childrenTree, cache),
            }));
        }

        return {
            activo: config.activo,
            /**
             * @param {Object[]} menus menús con su `childrenTree`
             * @returns {{ menu: Object, hijos: Object[] }[]} copia ordenada en todos los niveles
             */
            ordenar(menus) {
                return ordenarArbol(menus, new Map());
            },
            /** Clics propios de un menú, o 0 si el usuario no ordena por frecuencia. */
            getClics(menu) {
                return config.ordenar ? clics[menu.id] || 0 : 0;
            },
            /** Suma un clic sin bloquear la navegación. */
            registrar(menu) {
                if (!config.activo || !menu?.id || !menu.actionID) {
                    return;
                }
                clics[menu.id] = (clics[menu.id] || 0) + 1;
                orm.silent.call("menu.lateral.click", "registrar_clic", [menu.id]).catch(() => {
                    // Sin conexión se pierde un clic del contador, nada más.
                });
            },
        };
    },
};

registry.category("services").add("menu_lateral", menuLateralService);
