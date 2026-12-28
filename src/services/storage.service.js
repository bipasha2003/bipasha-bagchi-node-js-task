const { useBlobStorage } = require('../config/env');

module.exports = useBlobStorage ? require('./storage/blob') : require('./storage/local');
