const { series, parallel, src, dest, watch } = require('gulp');
const pug = require('gulp-pug');
const sass = require('gulp-sass')(require('sass'));
const ts = require('gulp-typescript');
const  { deleteAsync } = require('del');
const browserSync = require('browser-sync').create();
const autoprefixer = require('autoprefixer');
const cssnano = require('cssnano');
const postcss = require('gulp-postcss');
const svgstore = require('gulp-svgstore');
const webpackStream = require('webpack-stream');
const webpack = require('webpack');

// Пути
const paths = {
  html: 'src/views/**/*.pug',
  htmlWatch: 'src/**/*.pug',
  scss: 'src/styles/*.scss',
  scssWatch: 'src/**/*.scss',
  ts: 'src/scripts/**/*.ts',
  tsWatch: 'src/**/*.ts',
  fonts: 'src/assets/fonts/*',
  images: 'src/assets/images/*',
  svg: "src/assets/icons/*.svg",
  dist: 'dist'
};

const webpackConfig = {
  mode: 'development',
  devtool: 'inline-source-map',
  resolve: {
    extensions: ['.ts', '.js']
  },
  module: {
    rules: [
      {
        test: /\.ts$/,
        use: 'ts-loader',
        exclude: /node_modules/,
      }
    ]
  },
  output: {
    filename: 'index.js'
  }
};

// Очистка папки дистрибутива перед сборкой
async function clean() {
  return await deleteAsync(paths.dist);
}

// Компилируем PUG-шаблоны в HTML
function compilePug() {
  return src(paths.html)
    .pipe(pug())
    .pipe(dest(`${paths.dist}`));
}

// Компилируем SCSS в CSS
function compileScss() {
  const plugins = [
    autoprefixer(),
    cssnano()
  ];

  return src(paths.scss)
    .pipe(sass().on('error', sass.logError))
    .pipe(postcss(plugins))
    .pipe(dest(`${paths.dist}/styles`));
}

function copyFonts() {
    return src(paths.fonts, { encoding: false }).pipe(dest(`${paths.dist}/fonts`))
}

function copyImages() {
    return src(paths.images, { encoding: false }).pipe(dest(`${paths.dist}/images`))
}

function createSvgSprite() {
    return src(paths.svg)
        .pipe(svgstore())
        .pipe(dest(`${paths.dist}/icons`));
}

// Типизация TypeScript и компиляция JS
function compileTs() {
  return src('src/scripts/index.ts')
    .pipe(webpackStream(webpackConfig, webpack))
    .pipe(dest(`${paths.dist}/scripts`));
}

// Запускаем сервер с поддержкой автоматического обновления страниц
function startServer(cb) {
  browserSync.init({
    server: {
      baseDir: paths.dist
    }
  });
  cb();
}

// Наблюдаем изменения файлов и обновляем браузер автоматически
function reload(done) {
  browserSync.reload();
  done();
}

function watchFiles() {
  watch([paths.htmlWatch], series(compilePug, reload));
  watch([paths.scssWatch], series(compileScss, reload));
  watch([paths.tsWatch], series(compileTs, reload));
}

exports.build = series(clean, parallel(compilePug, compileScss, compileTs, copyFonts, copyImages, createSvgSprite));
exports.watch = series(exports.build, parallel(startServer, watchFiles));
exports.default = exports.build;