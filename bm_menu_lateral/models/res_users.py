from odoo import fields, models


class ResUsers(models.Model):
    _inherit = 'res.users'

    menu_lateral_activo = fields.Boolean(
        string='Usar menú lateral',
        default=True,
        user_writeable=True,
        help='El botón de menú de inicio abre un panel lateral en lugar del menú desplegable estándar.',
    )
    menu_lateral_ordenar = fields.Boolean(
        string='Ordenar por frecuencia de uso',
        default=True,
        user_writeable=True,
        help='Muestra primero los elementos en los que haces clic con más frecuencia.',
    )

    def action_menu_lateral_reiniciar(self):
        """Borra los contadores del usuario actual y recarga la interfaz."""
        self.env['menu.lateral.click'].sudo().search([('user_id', '=', self.env.uid)]).unlink()
        return {'type': 'ir.actions.client', 'tag': 'reload_context'}
