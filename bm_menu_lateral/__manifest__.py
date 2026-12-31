{
    'name': 'Menú Lateral Inteligente',
    'version': '20.0.1.1.0',
    'category': 'Productivity',
    'summary': 'Menú lateral en el botón de inicio, ordenado según los elementos más usados por cada usuario',
    'description': """
Menú Lateral Inteligente
========================
- El botón de menú de inicio abre un panel lateral con las aplicaciones y sus submenús.
- Un buscador encuentra cualquier aplicación o submenú, sin distinguir tildes ni mayúsculas.
- Los elementos se ordenan según la cantidad de clics de cada usuario.
- Cada usuario puede activar o desactivar el panel y el orden desde sus preferencias.
""",
    'author': 'Bill Morris',
    'website': 'https://www.billingmorris.com',
    'maintainer': 'Bill Morris',
    'support': 'billingmorris@gmail.com',
    'license': 'LGPL-3',
    'depends': ['web'],
    'data': [
        'security/ir.access.csv',
        'views/res_users_views.xml',
    ],
    'assets': {
        'web.assets_backend': [
            'bm_menu_lateral/static/src/**/*',
        ],
    },
    'installable': True,
    'application': False,
}
