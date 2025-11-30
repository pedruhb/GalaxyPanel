var defaults = {
	maxFileSizePreview: "1M",
	allowedFileExtensions: ['jar'],
	messages: {
		'default': 'Arraste e solte um arquivo aqui ou clique aqui',
		'replace': 'Arraste e solte um arquivo aqui ou clique para substituir',
		'remove':  'Remover',
		'error':   'Opa, algo errado aconteceu.            '
	},
	error: {
		'fileSize': 'O tamanho do arquivo é muito grande. ({{ value }} max).',
		'minWidth': 'A largura da imagem é muito pequena ({{ value }}}px min).',
		'maxWidth': 'A largura da imagem é muito grande ({{ value }}}px max).',
		'minHeight': 'A altura da imagem é muito pequena ({{ value }}}px min).',
		'maxHeight': 'A altura da imagem é muito grande ({{ value }}px max).',
		'imageFormat': 'Esse tipo de imagem não é suportada, apenas ({{ value }}).',
		'fileExtension': 'Esse tipo de arquivo não é suportado, apenas ({{ value }}).'
	},
};

$('.dropify').dropify(defaults);