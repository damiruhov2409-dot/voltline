// Текст релиза: как запустить и что нового (список берётся из shared/news.js). Заодно сверяет метку с версией игры.
import {VERSION,UPDATES} from '../shared/news.js';
const tag=process.argv[2];if(tag!=='v'+VERSION){console.error(`Метка ${tag} не совпадает с версией игры ${VERSION}`);process.exit(1)}
console.log(`Скачайте \`VOLTLINE.exe\` ниже и дважды щёлкните по нему. Устанавливать ничего не нужно.\n\nЕсли Windows покажет синее окно с предупреждением, нажмите «Подробнее», затем «Выполнить в любом случае»: у файла нет платной цифровой подписи.\n\n### Что нового\n${UPDATES.find(u=>u.v===VERSION).l.map(x=>'- '+x).join('\n')}`);
