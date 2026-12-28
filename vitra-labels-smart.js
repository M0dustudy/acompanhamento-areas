/* VITRA — leitura e identificação assistida de etiquetas (piloto admin).
   Referência: DOC.CQ.056, 12/09/2026, pp. 2–5, 10–33 e 39–42.
   Não presume conformidade visual nem transforma uma leitura OCR em aprovação. */
(function(){
"use strict";
const catalog=[{"barcode":"7898941149994","client":"caco","product":"Uva Thompson","variety":"","color":"branca","weight":"","klass":"","kind":""},{"barcode":"7898366000542","client":"docemel","product":"Uva verde sem semente","variety":"","color":"branca","weight":"","klass":"","kind":""},{"barcode":"7898366000429","client":"docemel","product":"Uva vermelha sem semente","variety":"","color":"vermelha","weight":"","klass":"","kind":""},{"barcode":"7898366001754","client":"docemel","product":"Uva Vitória","variety":"vitoria","color":"negra","weight":"","klass":"","kind":""},{"barcode":"7898366000481","client":"docemel","product":"Uva Midnight","variety":"midnight","color":"negra","weight":"","klass":"","kind":""},{"barcode":"7898366000412","client":"docemel","product":"Uva Benitaka","variety":"","color":"vermelha","weight":"","klass":"","kind":""},{"barcode":"7898366000504","client":"docemel","product":"Uva Red Globe","variety":"redglobe","color":"vermelha","weight":"","klass":"","kind":""},{"barcode":"7898366001358","client":"docemel","product":"Cinta Dahora · Vitória","variety":"vitoria","color":"negra","weight":"250","klass":"","kind":"cinta250"},{"barcode":"7898366002898","client":"docemel","product":"Cinta Pick&Nick · uva verde","variety":"","color":"branca","weight":"250","klass":"","kind":"cinta250"},{"barcode":"7898366003604","client":"docemel","product":"Cinta Pick&Nick · uva verde","variety":"","color":"branca","weight":"500","klass":"","kind":"cinta500"},{"barcode":"7898366003598","client":"docemel","product":"Cinta Pick&Nick · uva vermelha","variety":"","color":"vermelha","weight":"500","klass":"","kind":"cinta500"},{"barcode":"7898366003611","client":"docemel","product":"Cinta Pick&Nick · Vitória","variety":"vitoria","color":"negra","weight":"500","klass":"","kind":"cinta500"},{"barcode":"7898366000542","client":"trielo","product":"Uva verde sem semente","variety":"","color":"branca","weight":"","klass":"","kind":""},{"barcode":"7898366000429","client":"trielo","product":"Uva vermelha sem semente","variety":"","color":"vermelha","weight":"","klass":"","kind":""},{"barcode":"7898366001754","client":"trielo","product":"Uva Vitória","variety":"vitoria","color":"negra","weight":"","klass":"","kind":""},{"barcode":"7898366000481","client":"trielo","product":"Uva Midnight","variety":"midnight","color":"negra","weight":"","klass":"","kind":""},{"barcode":"7898366000412","client":"trielo","product":"Uva Benitaka","variety":"","color":"vermelha","weight":"","klass":"","kind":""},{"barcode":"7898366000504","client":"trielo","product":"Uva Red Globe","variety":"redglobe","color":"vermelha","weight":"","klass":"","kind":""},{"barcode":"7898366001358","client":"trielo","product":"Cinta Dahora · Vitória","variety":"vitoria","color":"negra","weight":"250","klass":"","kind":"cinta250"},{"barcode":"7898366002898","client":"trielo","product":"Cinta Pick&Nick · uva verde","variety":"","color":"branca","weight":"250","klass":"","kind":"cinta250"},{"barcode":"7898366003604","client":"trielo","product":"Cinta Pick&Nick · uva verde","variety":"","color":"branca","weight":"500","klass":"","kind":"cinta500"},{"barcode":"7898366003598","client":"trielo","product":"Cinta Pick&Nick · uva vermelha","variety":"","color":"vermelha","weight":"500","klass":"","kind":"cinta500"},{"barcode":"7898366003611","client":"trielo","product":"Cinta Pick&Nick · Vitória","variety":"vitoria","color":"negra","weight":"500","klass":"","kind":"cinta500"},{"barcode":"7898906610095","client":"debrand","product":"Uva Thompson","variety":"","color":"branca","weight":"500","klass":"","kind":""},{"barcode":"7898906610217","client":"debrand","product":"Uva Crimson","variety":"","color":"vermelha","weight":"500","klass":"","kind":""},{"barcode":"7898906610149","client":"debrand","product":"Uva Red Globe","variety":"redglobe","color":"vermelha","weight":"500","klass":"","kind":""},{"barcode":"7898906610279","client":"debrand","product":"Uva Vitória","variety":"vitoria","color":"negra","weight":"500","klass":"","kind":""},{"barcode":"7898906610101","client":"debrand","product":"Uva Benitaka","variety":"","color":"vermelha","weight":"500","klass":"","kind":""},{"barcode":"7898906610262","client":"debrand","product":"Uva mista","variety":"mista","color":"mista","weight":"500","klass":"","kind":""},{"barcode":"0751320764195","client":"tt","product":"Uva Núbia / Jubilee","variety":"nubia","color":"negra","weight":"500","klass":"","kind":""},{"barcode":"0751320764140","client":"tt","product":"Uva mista","variety":"mista","color":"mista","weight":"500","klass":"","kind":""},{"barcode":"0751320764133","client":"tt","product":"Uva Thompson","variety":"","color":"branca","weight":"500","klass":"","kind":""},{"barcode":"0609963080076","client":"tt","product":"Uva verde","variety":"","color":"branca","weight":"250","klass":"","kind":""},{"barcode":"0751320764102","client":"tt","product":"Uva black sem semente / Vitória","variety":"vitoria","color":"negra","weight":"500","klass":"","kind":""},{"barcode":"7898954999197","client":"tt","product":"Uva Ísis","variety":"isis","color":"vermelha","weight":"500","klass":"","kind":""},{"barcode":"0751320764126","client":"tt","product":"Uva Crimson / Ísis","variety":"isis","color":"vermelha","weight":"500","klass":"","kind":""},{"barcode":"7898923868974","client":"assai","product":"Uva clara sem semente / Thompson","variety":"","color":"branca","weight":"","klass":"","kind":""},{"barcode":"7898923868981","client":"assai","product":"Uva preta sem semente / Vitória","variety":"","color":"negra","weight":"","klass":"","kind":""},{"barcode":"7898923868998","client":"assai","product":"Uva vermelha sem semente / Crimson","variety":"","color":"vermelha","weight":"","klass":"","kind":""},{"barcode":"7898923868974","client":"paguemenos","product":"Uva clara sem semente / Thompson","variety":"","color":"branca","weight":"","klass":"","kind":""},{"barcode":"7898923868981","client":"paguemenos","product":"Uva preta sem semente / Vitória","variety":"","color":"negra","weight":"","klass":"","kind":""},{"barcode":"7898923868998","client":"paguemenos","product":"Uva vermelha sem semente / Crimson","variety":"","color":"vermelha","weight":"","klass":"","kind":""},{"barcode":"7898923868974","client":"casaavenida","product":"Uva clara sem semente / Thompson","variety":"","color":"branca","weight":"","klass":"","kind":""},{"barcode":"7898923868981","client":"casaavenida","product":"Uva preta sem semente / Vitória","variety":"","color":"negra","weight":"","klass":"","kind":""},{"barcode":"7898923868998","client":"casaavenida","product":"Uva vermelha sem semente / Crimson","variety":"","color":"vermelha","weight":"","klass":"","kind":""},{"barcode":"7898923868974","client":"gmap","product":"Uva clara sem semente / Thompson","variety":"","color":"branca","weight":"","klass":"","kind":""},{"barcode":"7898923868981","client":"gmap","product":"Uva preta sem semente / Vitória","variety":"","color":"negra","weight":"","klass":"","kind":""},{"barcode":"7898923868998","client":"gmap","product":"Uva vermelha sem semente / Crimson","variety":"","color":"vermelha","weight":"","klass":"","kind":""},{"barcode":"7898923868974","client":"condor","product":"Uva clara sem semente / Thompson","variety":"","color":"branca","weight":"","klass":"","kind":""},{"barcode":"7898923868981","client":"condor","product":"Uva preta sem semente / Vitória","variety":"","color":"negra","weight":"","klass":"","kind":""},{"barcode":"7898923868998","client":"condor","product":"Uva vermelha sem semente / Crimson","variety":"","color":"vermelha","weight":"","klass":"","kind":""},{"barcode":"7898923868172","client":"paguemenos","product":"Uva preta com semente / Sweet Jubilee","variety":"","color":"negra","weight":"","klass":"","kind":""},{"barcode":"7898923868172","client":"casaavenida","product":"Uva preta com semente / Sweet Jubilee","variety":"","color":"negra","weight":"","klass":"","kind":""},{"barcode":"7898923868172","client":"gmap","product":"Uva preta com semente / Sweet Jubilee","variety":"","color":"negra","weight":"","klass":"","kind":""},{"barcode":"7898923868172","client":"condor","product":"Uva preta com semente / Sweet Jubilee","variety":"","color":"negra","weight":"","klass":"","kind":""},{"barcode":"7898923868325","client":"mambo","product":"Uva preta sem semente","variety":"","color":"negra","weight":"","klass":"","kind":""},{"barcode":"7898923868301","client":"mambo","product":"Uva clara sem semente / S. Crisp","variety":"","color":"branca","weight":"","klass":"","kind":""},{"barcode":"7898923868318","client":"mambo","product":"Uva vermelha sem semente / C. Crush","variety":"","color":"vermelha","weight":"","klass":"","kind":""},{"barcode":"7898746820432","client":"patrulha","product":"Uva preta","variety":"","color":"negra","weight":"250","klass":"","kind":""},{"barcode":"7898746820425","client":"patrulha","product":"Uva branca","variety":"","color":"branca","weight":"250","klass":"","kind":""},{"barcode":"7898746820449","client":"patrulha","product":"Uva vermelha","variety":"","color":"vermelha","weight":"250","klass":"","kind":""},{"barcode":"7898746820395","client":"patrulha","product":"Uva preta","variety":"","color":"negra","weight":"500","klass":"","kind":""},{"barcode":"7898746820371","client":"patrulha","product":"Uva branca","variety":"","color":"branca","weight":"500","klass":"","kind":""},{"barcode":"7898746820456","client":"patrulha","product":"Uva vermelha","variety":"","color":"vermelha","weight":"500","klass":"","kind":""},{"barcode":"7898746820401","client":"patrulha","product":"Uva mista branca/preta","variety":"mista","color":"mista","weight":"500","klass":"","kind":""},{"barcode":"7898746820418","client":"patrulha","product":"Uva mista branca/vermelha","variety":"mista","color":"mista","weight":"500","klass":"","kind":""},{"barcode":"7898968700079","client":"sangiuseppe","product":"Uva mista","variety":"mista","color":"mista","weight":"","klass":"","kind":""},{"barcode":"7898968700031","client":"sangiuseppe","product":"Uva Thompson","variety":"","color":"branca","weight":"","klass":"","kind":""},{"barcode":"7898968700024","client":"sangiuseppe","product":"Uva Crimson","variety":"","color":"vermelha","weight":"","klass":"","kind":""},{"barcode":"7898968700000","client":"sangiuseppe","product":"Uva Vitória","variety":"vitoria","color":"negra","weight":"","klass":"","kind":""},{"barcode":"7898968700055","client":"sangiuseppe","product":"Uva Rubi","variety":"","color":"vermelha","weight":"","klass":"","kind":""},{"barcode":"7898968700086","client":"sangiuseppe","product":"Uva Benitaka","variety":"","color":"vermelha","weight":"","klass":"","kind":""},{"barcode":"7898968700017","client":"sangiuseppe","product":"Uva Niagara","variety":"","color":"branca","weight":"","klass":"","kind":""},{"barcode":"7898968700048","client":"sangiuseppe","product":"Uva Itália","variety":"","color":"branca","weight":"","klass":"","kind":""},{"barcode":"7898968700062","client":"sangiuseppe","product":"Uva Ísis","variety":"isis","color":"vermelha","weight":"","klass":"","kind":""},{"barcode":"7895000334674","client":"cia","product":"Qualitá · vermelha sem semente","variety":"","color":"vermelha","weight":"","klass":"","kind":""},{"barcode":"7898948102077","client":"cia","product":"Qualitá · clara sem semente","variety":"","color":"branca","weight":"","klass":"","kind":""},{"barcode":"7895000365241","client":"cia","product":"Qualitá · preta sem semente","variety":"","color":"negra","weight":"","klass":"","kind":""},{"barcode":"7895000356096","client":"cia","product":"Qualitá · mista sem semente","variety":"mista","color":"mista","weight":"","klass":"","kind":""},{"barcode":"7895000356089","client":"cia","product":"Qualitá · Itália","variety":"","color":"branca","weight":"","klass":"","kind":""},{"barcode":"7898901796893","client":"cia","product":"Qualitá · Benitaka","variety":"","color":"vermelha","weight":"","klass":"","kind":""},{"barcode":"7895000356102","client":"cia","product":"Qualitá · mista com semente","variety":"mista","color":"mista","weight":"","klass":"","kind":""},{"barcode":"7895000356072","client":"cia","product":"Qualitá · vermelha com semente","variety":"","color":"vermelha","weight":"","klass":"","kind":""},{"barcode":"7895000334698","client":"cia","product":"Qualitá · preta com semente","variety":"","color":"negra","weight":"","klass":"","kind":""},{"barcode":"7891103206894","client":"carrefour","product":"Carrefour Mercado · clara sem semente","variety":"","color":"branca","weight":"500","klass":"","kind":""},{"barcode":"7891103206900","client":"carrefour","product":"Carrefour Mercado · vermelha sem semente","variety":"","color":"vermelha","weight":"500","klass":"","kind":""},{"barcode":"7891103206924","client":"carrefour","product":"Carrefour Mercado · preta sem semente","variety":"","color":"negra","weight":"500","klass":"","kind":""},{"barcode":"7891103206979","client":"carrefour","product":"Carrefour Mercado · preta especial","variety":"","color":"negra","weight":"500","klass":"","kind":""},{"barcode":"7891103206931","client":"carrefour","product":"Carrefour Mercado · preta com semente","variety":"","color":"negra","weight":"500","klass":"","kind":""},{"barcode":"7891103206917","client":"carrefour","product":"Carrefour Mercado · vermelha com semente","variety":"","color":"vermelha","weight":"500","klass":"","kind":""},{"barcode":"7891103206870","client":"sq","product":"Carrefour S&Q · clara especial","variety":"","color":"branca","weight":"500","klass":"","kind":""},{"barcode":"7891103206740","client":"sq","product":"Carrefour S&Q · clara sem semente","variety":"","color":"branca","weight":"500","klass":"","kind":""},{"barcode":"7891103206771","client":"sq","product":"Carrefour S&Q · preta sem semente","variety":"","color":"negra","weight":"500","klass":"","kind":""},{"barcode":"7891103206887","client":"sq","product":"Carrefour S&Q · preta especial","variety":"","color":"negra","weight":"500","klass":"","kind":""},{"barcode":"7891103206757","client":"sq","product":"Carrefour S&Q · vermelha sem semente","variety":"","color":"vermelha","weight":"500","klass":"","kind":""},{"barcode":"7891103206764","client":"sq","product":"Carrefour S&Q · vermelha com semente","variety":"","color":"vermelha","weight":"500","klass":"","kind":""},{"barcode":"7891103206788","client":"sq","product":"Carrefour S&Q · preta com semente","variety":"","color":"negra","weight":"500","klass":"","kind":""},{"barcode":"7891103524776","client":"sq","product":"Carrefour S&Q · mista sem semente","variety":"mista","color":"mista","weight":"500","klass":"","kind":""},{"barcode":"7891103206849","client":"sq","product":"Carrefour S&Q · clara sem semente","variety":"","color":"branca","weight":"250","klass":"","kind":""},{"barcode":"7891103206863","client":"sq","product":"Carrefour S&Q · preta sem semente","variety":"","color":"negra","weight":"250","klass":"","kind":""},{"barcode":"7891103206856","client":"sq","product":"Carrefour S&Q · vermelha sem semente","variety":"","color":"vermelha","weight":"250","klass":"","kind":""},{"barcode":"7898923868424","client":"expofrut","product":"Algodão Doce","variety":"","color":"branca","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868592","client":"expofrut","product":"Algodão Doce","variety":"","color":"branca","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868127","client":"expofrut","product":"ARRA 15","variety":"arra15","color":"branca","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868295","client":"expofrut","product":"ARRA 15","variety":"arra15","color":"branca","weight":"250","klass":"Campesita","kind":""},{"barcode":"7898923868585","client":"expofrut","product":"ARRA 15","variety":"arra15","color":"branca","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868639","client":"expofrut","product":"ARRA 15","variety":"arra15","color":"branca","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868653","client":"expofrut","product":"ARRA 15","variety":"arra15","color":"branca","weight":"250","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868042","client":"expofrut","product":"ARRA 15","variety":"arra15","color":"branca","weight":"500","klass":"Selecionada","kind":""},{"barcode":"7898923868578","client":"expofrut","product":"Autumn Crisp","variety":"autumn","color":"branca","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868646","client":"expofrut","product":"Autumn Crisp","variety":"autumn","color":"branca","weight":"250","klass":"Campesita","kind":""},{"barcode":"7898923868851","client":"expofrut","product":"Autumn Crisp","variety":"autumn","color":"branca","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868875","client":"expofrut","product":"Autumn Crisp","variety":"autumn","color":"branca","weight":"500","klass":"Selecionada","kind":""},{"barcode":"7898923868882","client":"expofrut","product":"Autumn Crisp","variety":"autumn","color":"branca","weight":"250","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868936","client":"expofrut","product":"Autumn Crisp","variety":"autumn","color":"branca","weight":"400","klass":"Campesita","kind":""},{"barcode":"7898923868066","client":"expofrut","product":"Black Seedless","variety":"","color":"negra","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868912","client":"expofrut","product":"Black Seedless","variety":"","color":"negra","weight":"500","klass":"Selecionada","kind":""},{"barcode":"7898923868455","client":"expofrut","product":"Cherry Crush","variety":"cherry","color":"vermelha","weight":"250","klass":"Campesita","kind":""},{"barcode":"7898923868547","client":"expofrut","product":"Cherry Crush","variety":"cherry","color":"vermelha","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868554","client":"expofrut","product":"Cherry Crush","variety":"cherry","color":"vermelha","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868561","client":"expofrut","product":"Cherry Crush","variety":"cherry","color":"vermelha","weight":"500","klass":"Selecionada","kind":""},{"barcode":"7898923868615","client":"expofrut","product":"Cherry Crush","variety":"cherry","color":"vermelha","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868813","client":"expofrut","product":"Cherry Crush","variety":"cherry","color":"vermelha","weight":"250","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868950","client":"expofrut","product":"Cherry Crush","variety":"cherry","color":"vermelha","weight":"400","klass":"Campesita","kind":""},{"barcode":"7898923868202","client":"expofrut","product":"Clara sem semente","variety":"","color":"branca","weight":"400","klass":"Campesita","kind":""},{"barcode":"7898923868301","client":"expofrut","product":"Clara sem semente","variety":"","color":"branca","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868974","client":"expofrut","product":"Clara sem semente","variety":"","color":"branca","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868707","client":"expofrut","product":"Ísis","variety":"isis","color":"vermelha","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868714","client":"expofrut","product":"Ísis","variety":"isis","color":"vermelha","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868721","client":"expofrut","product":"Ísis","variety":"isis","color":"vermelha","weight":"500","klass":"Selecionada","kind":""},{"barcode":"7898923868738","client":"expofrut","product":"Ísis","variety":"isis","color":"vermelha","weight":"250","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868790","client":"expofrut","product":"Ísis","variety":"isis","color":"vermelha","weight":"500","klass":"Sabor","kind":""},{"barcode":"7898923868806","client":"expofrut","product":"Ísis","variety":"isis","color":"vermelha","weight":"250","klass":"Campesita","kind":""},{"barcode":"7898923868899","client":"expofrut","product":"Itum 9","variety":"itum9","color":"vermelha","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868905","client":"expofrut","product":"Itum 9","variety":"itum9","color":"vermelha","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868929","client":"expofrut","product":"Itum 9","variety":"itum9","color":"vermelha","weight":"250","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868660","client":"expofrut","product":"Melodia","variety":"melodia","color":"vermelha","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868677","client":"expofrut","product":"Melodia","variety":"melodia","color":"vermelha","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868684","client":"expofrut","product":"Melodia","variety":"melodia","color":"vermelha","weight":"500","klass":"Selecionada","kind":""},{"barcode":"7898923868691","client":"expofrut","product":"Melodia","variety":"melodia","color":"vermelha","weight":"250","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868356","client":"expofrut","product":"Midnight Beauty","variety":"midnight","color":"negra","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868363","client":"expofrut","product":"Midnight Beauty","variety":"midnight","color":"negra","weight":"250","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868073","client":"expofrut","product":"Midnight Beauty","variety":"midnight","color":"negra","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868097","client":"expofrut","product":"Midnight Beauty","variety":"midnight","color":"negra","weight":"500","klass":"Selecionada","kind":""},{"barcode":"7898923868165","client":"expofrut","product":"Mista","variety":"mista","color":"mista","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868370","client":"expofrut","product":"Mista","variety":"mista","color":"mista","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868417","client":"expofrut","product":"Mista","variety":"mista","color":"mista","weight":"400","klass":"Campesita","kind":""},{"barcode":"7898923868820","client":"expofrut","product":"Núbia","variety":"nubia","color":"negra","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868837","client":"expofrut","product":"Núbia","variety":"nubia","color":"negra","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868844","client":"expofrut","product":"Núbia","variety":"nubia","color":"negra","weight":"500","klass":"Selecionada","kind":""},{"barcode":"7898923868172","client":"expofrut","product":"Preta com semente","variety":"","color":"negra","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868400","client":"expofrut","product":"Preta sem semente","variety":"","color":"negra","weight":"400","klass":"Campesita","kind":""},{"barcode":"7898923868325","client":"expofrut","product":"Preta sem semente","variety":"","color":"negra","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868981","client":"expofrut","product":"Preta sem semente","variety":"","color":"negra","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868387","client":"expofrut","product":"Red Globe","variety":"redglobe","color":"vermelha","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868394","client":"expofrut","product":"Red Globe","variety":"redglobe","color":"vermelha","weight":"500","klass":"Selecionada","kind":""},{"barcode":"7898923868080","client":"expofrut","product":"Red Globe","variety":"redglobe","color":"vermelha","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868608","client":"expofrut","product":"Red Seedless","variety":"","color":"vermelha","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868523","client":"expofrut","product":"Red Seedless","variety":"","color":"vermelha","weight":"500","klass":"Selecionada","kind":""},{"barcode":"7898923868103","client":"expofrut","product":"Scarlotta","variety":"scarlotta","color":"vermelha","weight":"500","klass":"Extra","kind":""},{"barcode":"7898923868431","client":"expofrut","product":"Scarlotta","variety":"scarlotta","color":"vermelha","weight":"250","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868622","client":"expofrut","product":"Scarlotta","variety":"scarlotta","color":"vermelha","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868035","client":"expofrut","product":"Scarlotta","variety":"scarlotta","color":"vermelha","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868059","client":"expofrut","product":"Scarlotta","variety":"scarlotta","color":"vermelha","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868134","client":"expofrut","product":"Sugar Crisp","variety":"sugar","color":"branca","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868189","client":"expofrut","product":"Sugar Crisp","variety":"sugar","color":"branca","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868462","client":"expofrut","product":"Sugar Crisp","variety":"sugar","color":"branca","weight":"250","klass":"Campesita","kind":""},{"barcode":"7898923868240","client":"expofrut","product":"Sugar Crisp","variety":"sugar","color":"branca","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868257","client":"expofrut","product":"Sugar Crisp","variety":"sugar","color":"branca","weight":"500","klass":"Selecionada","kind":""},{"barcode":"7898923868349","client":"expofrut","product":"Sugar Crisp","variety":"sugar","color":"branca","weight":"250","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868448","client":"expofrut","product":"Sugar Crisp","variety":"sugar","color":"branca","weight":"500","klass":"Sabor","kind":""},{"barcode":"7898923868110","client":"expofrut","product":"Sweet Globe","variety":"sweet","color":"branca","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868479","client":"expofrut","product":"Sweet Globe","variety":"sweet","color":"branca","weight":"500","klass":"Selecionada","kind":""},{"barcode":"7898923868486","client":"expofrut","product":"Sweet Globe","variety":"sweet","color":"branca","weight":"250","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868493","client":"expofrut","product":"Sweet Globe","variety":"sweet","color":"branca","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868264","client":"expofrut","product":"Thompson","variety":"","color":"branca","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868271","client":"expofrut","product":"Thompson","variety":"","color":"branca","weight":"500","klass":"Extra","kind":""},{"barcode":"7898923868509","client":"expofrut","product":"Thompson","variety":"","color":"branca","weight":"250","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868028","client":"expofrut","product":"Thompson","variety":"","color":"branca","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868745","client":"expofrut","product":"Timpson","variety":"timpson","color":"branca","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868752","client":"expofrut","product":"Timpson","variety":"timpson","color":"branca","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868769","client":"expofrut","product":"Timpson","variety":"timpson","color":"branca","weight":"500","klass":"Selecionada","kind":""},{"barcode":"7898923868776","client":"expofrut","product":"Timpson","variety":"timpson","color":"branca","weight":"250","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868332","client":"expofrut","product":"Vermelha sem semente","variety":"","color":"vermelha","weight":"400","klass":"Campesita","kind":""},{"barcode":"7898923868318","client":"expofrut","product":"Vermelha sem semente","variety":"","color":"vermelha","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868998","client":"expofrut","product":"Vermelha sem semente","variety":"","color":"vermelha","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868158","client":"expofrut","product":"Vitória","variety":"vitoria","color":"negra","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868196","client":"expofrut","product":"Vitória","variety":"vitoria","color":"negra","weight":"500","klass":"Campesita","kind":""},{"barcode":"7898923868226","client":"expofrut","product":"Vitória","variety":"vitoria","color":"negra","weight":"500","klass":"Extra","kind":""},{"barcode":"7898923868233","client":"expofrut","product":"Vitória","variety":"vitoria","color":"negra","weight":"250","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868967","client":"expofrut","product":"Vitória","variety":"vitoria","color":"negra","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868530","client":"expofrut","product":"Vitória","variety":"vitoria","color":"negra","weight":"250","klass":"Campesita","kind":""},{"barcode":"7898923868219","client":"expofrut","product":"Vitória","variety":"vitoria","color":"negra","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868011","client":"expofrut","product":"White Seedless","variety":"","color":"branca","weight":"500","klass":"Exportação","kind":""},{"barcode":"7898923868141","client":"expofrut","product":"White Seedless","variety":"","color":"branca","weight":"500","klass":"Happy Tree / Extra A","kind":""},{"barcode":"7898923868516","client":"expofrut","product":"White Seedless","variety":"","color":"branca","weight":"500","klass":"Selecionada","kind":""}];
const clients=[["expofrut","Expofrut / Novo Rumo",["EXPOFRUT","NOVO RUMO"]],["caco","CACO",["CACO"]],["docemel","Doce Mel",["DOCE MEL","PICK NICK","PICK&NICK","DAHORA"]],["trielo","Trielo",["TRIELO"]],["debrand","Comércio de Frutas Debrand",["DEBRAND"]],["tt","T&T",["T&T"]],["assai","Assaí / Bratrade",["ASSAI","ASSAÍ","BRATRADE"]],["paguemenos","Pague Menos",["PAGUE MENOS"]],["casaavenida","Casa Avenida",["CASA AVENIDA"]],["gmap","GMAP",["GMAP"]],["condor","Condor",["CONDOR"]],["mambo","Mambo",["MAMBO"]],["patrulha","Patrulha Canina",["PATRULHA CANINA"]],["sangiuseppe","San Giuseppe",["SAN GIUSEPPE"]],["potiguara","Potiguara",["POTIGUARA"]],["cia","CIA PA / Qualitá",["QUALITA","QUALITÁ","CIA PA"]],["cia-sp","CIA PA São Paulo",["CIA PA SP"]],["cia-rj","CIA PA Rio de Janeiro",["CIA PA RJ"]],["cia-pe","CIA PA Pernambuco",["CIA PA PE"]],["cia-ce","CIA PA Ceará",["CIA PA CE"]],["carrefour","Carrefour Mercado",["CARREFOUR MERCADO","CARREFOUR EXPO"]],["sq","Carrefour S&Q",["S&Q"]],["outro","Outro cliente / modelo aprovado",[]]], varieties=[["arra15","ARRA 15 / ARRA Sweeties","AR",["ARRA 15","ARRA SWEETIES"]],["sugar","Sugar Crisp / IFG Eleven","SR",["SUGAR CRISP","IFG ELEVEN"]],["autumn","Autumn Crisp","AC",["AUTUMN CRISP","SUGRATHIRTYFIVE"]],["sweet","Sweet Globe / IFG Ten","SG",["SWEET GLOBE","IFG TEN"]],["timpson","Timpson / Sheegene 2","TI",["TIMPSON","SHEEGENE 2"]],["vitoria","BRS Vitória","VI",["BRS VITORIA","BRS VITÓRIA","UVA VITORIA","UVA VITÓRIA"]],["melodia","BRS Melodia","ME",["BRS MELODIA","MELODIA"]],["nubia","BRS Núbia","NB",["NUBIA","NÚBIA"]],["isis","BRS Ísis","IS",["BRS ISIS","BRS ÍSIS","UVA ISIS"]],["midnight","Midnight Beauty","MB",["MIDNIGHT BEAUTY","MIDNIGHT"]],["scarlotta","Scarlotta Seedless","SC",["SCARLOTTA","SUGRANINETEEN"]],["itum9","Itum 9","I9",["ITUM 9","ITUMN NINE"]],["cherry","ARRA Cherry Crush","ACR",["CHERRY CRUSH","ARRA CHERRY"]],["redglobe","Red Globe","RG",["RED GLOBE"]],["mista","Uva mista","",["UVA MISTA"]]], kinds=[["caixa","Etiqueta de caixa"],["cumbuca","Cumbuca · peso a confirmar"],["cumbuca500","Cumbuca 500 g"],["cumbuca250","Cumbuca 250 g"],["cinta500","Cinta 500 g"],["cinta250","Cinta 250 g"],["selo","Selo / etiqueta de data"],["sacola","Sacola"],["exportacao","Exportação"],["outro","Outro modelo"]];
const classes=["Campesita","Happy Tree / Extra A","Extra","Sacola","Selecionada","Sabor","Exportação","Outra"];

/* Conferência por foto — interface isolada do piloto administrativo. */
// Entidades institucionais são consultadas somente no cadastro privado autenticado.
const producers=[];
const sortedClients=clients.slice().sort((a,b)=>a[1].localeCompare(b[1],"pt-BR",{sensitivity:"base"}));
const state={
 photo:null,url:null,sourceFile:null,sourceUrl:null,text:"",barcode:"",barcodeBars:"",barcodePrinted:"",detected:null,codeEvidence:[],pairedEvidence:null,pairRequested:false,
 identity:{client:"",kind:"",variety:"",klass:""},clientConfirmed:false,clientFromCatalog:false,
 expected:{raw:"",year:String(new Date().getFullYear()).slice(-2),area:"",valve:"",day:"",month:"",method:"",variety:"",klass:""},
 fields:{},sources:{},issues:[],matches:[],history:[],notes:"",reviewed:false,saved:false,sampleSaved:false,sampleSaving:false,
 mode:"empty",crop:{cx:.5,cy:.5,scale:.85,ratio:1.5},processing:false,sequence:0,cropActive:false,imageAngle:0,
 entities:[],refsLoaded:false,catalogLoaded:false,diag:null,detailId:null,photoAspect:0,scanCompleted:false,ocrFailed:false,reviewRequested:false,kindConfirmed:false,analysisError:"",barcodeRegion:null,ocrConflicts:[],ocrPasses:0,ocrRawPassages:[],traceVisualCheck:""
};
let ctx=null,cameraStream=null;
let localAIEnabled=Boolean(globalThis.navigator?.gpu&&typeof Worker!=="undefined"),localAIWorker=null,localAIBusy=false;
function localVisualRead(photo,update,deep=false){
 if(!navigator.gpu||typeof Worker==="undefined")return Promise.reject(Error("IA local indisponível neste navegador."));
 if(localAIBusy)return Promise.reject(Error("IA local ocupada."));
 localAIBusy=true;
 return new Promise((resolve,reject)=>{
  let timer;
  const cleanup=(reset)=>{clearTimeout(timer);localAIBusy=false;if(localAIWorker){localAIWorker.onmessage=null;localAIWorker.onerror=null;if(reset){localAIWorker.terminate();localAIWorker=null;}}};
  const fail=msg=>{cleanup(true);reject(Error(msg));};
  try{
   localAIWorker??=new Worker(new URL("vitra-label-ai-worker.js?v=20261126adaptive3",document.baseURI),{type:"module"});
   localAIWorker.onmessage=({data})=>{
    if(data.type==="progress")update("Preparando IA local · "+Math.max(0,Math.min(100,data.progress||0))+"% do arquivo");
    if(data.type==="reading")update("IA local interpretando a fotografia…");
    if(data.type==="result"){cleanup(false);resolve(Array.isArray(data.passages)?data.passages.filter(x=>typeof x==="string"&&x.trim()):[String(data.text||"")].filter(Boolean));}
    if(data.type==="error")fail(data.message||"IA local indisponível.");
   };
   localAIWorker.onerror=()=>fail("Não foi possível iniciar a IA local.");
   timer=setTimeout(()=>fail("Tempo limite da IA local atingido."),deep?150000:18000);
   localAIWorker.postMessage({photo,deep});
  }catch(e){fail(e.message);}
 });
}
const el=id=>document.getElementById(id);
const str=v=>String(v==null?"":v);
const esc=v=>str(v).replace(/[&<>"']/g,s=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[s]));
const norm=v=>str(v).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/\s+/g," ").trim();
const digits=v=>str(v).replace(/\D/g,"");
const distinct=a=>[...new Set(a.filter(Boolean))];
const catalogClient=id=>String(id||"").startsWith("cia-")?"cia":id;
const nameOf=(list,id)=>list.find(x=>x[0]===id)?.[1]||"A confirmar";
const eanValid=v=>{const n=digits(v);if(n.length!==13)return false;let sum=0;for(let k=0;k<12;k++)sum+=Number(n[k])*(k%2?3:1);return (10-sum%10)%10===Number(n[12]);};
const opts=(list,value,empty)=>'<option value="">'+esc(empty||"Selecione")+'</option>'+list.map(x=>'<option value="'+esc(x[0])+'"'+(x[0]===value?" selected":"")+'>'+esc(x[1])+'</option>').join("");
function notice(message,error=false){
 for(const e of [el("vl2-notice"),el("vl5-notice")]){if(!e)continue;e.hidden=!message||(!error&&e.id==="vl5-notice"&&!state.saved&&!state.sampleSaved&&!state.saving&&!state.sampleSaving);e.className=error?"vl2-notice vl2-error":"vl2-notice";e.textContent=message;}
}
function stopCamera(){
 if(cameraStream){cameraStream.getTracks().forEach(t=>t.stop());cameraStream=null;}
 const v=el("vl2-video");if(v){v.pause();v.srcObject=null;v.hidden=true;}
}
function releasePhoto(){
 stopCamera();
 for(const key of ["url","sourceUrl"])if(state[key]){URL.revokeObjectURL(state[key]);state[key]=null;}
 state.photo=null;state.sourceFile=null;
}
function resetScan(){
 state.sequence++;state.photo=null;state.text="";state.barcode="";state.barcodeBars="";state.barcodePrinted="";state.detected=null;state.codeEvidence=[];state.pairedEvidence=null;state.pairRequested=false;
 state.fields={};state.sources={};state.issues=[];state.matches=[];state.referenceChecks=[];state.referenceProducer=null;state.referenceMerchant=null;state.diag=null;state.reviewed=false;state.saved=false;state.sampleSaved=false;state.sampleSaving=false;
 state.identity={client:"",kind:"",variety:"",klass:""};state.clientConfirmed=false;state.clientFromCatalog=false;
 state.expected={raw:"",year:String(new Date().getFullYear()).slice(-2),area:"",valve:"",day:"",month:"",method:"",variety:"",klass:""};
 state.notes="";state.mode="empty";state.cropActive=false;state.imageAngle=0;state.analysisError="";state.barcodeRegion=null;state.photoAspect=0;state.scanCompleted=false;state.ocrFailed=false;state.ocrConflicts=[];state.ocrPasses=0;state.ocrRawPassages=[];state.reviewRequested=false;state.kindConfirmed=false;state.traceVisualCheck="";state.classVisual=false;state.labelTint="";state.orderOpen=false;
}
function formatCnpj(raw){
 const n=digits(raw);return n.length===14?n.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,"$1.$2.$3/$4-$5"):str(raw);
}
function cnpjVisualCandidate(fragment){
 const found=str(fragment).match(/\bCNPJ\s*[:#-]?\s*([0-9OQILSBZ|][0-9OQILSBZ|.\/ \t-]{12,24})/i);
 if(!found)return "";
 const raw=found[1].trim().toUpperCase();
 if(!/[OQILSBZ|]/.test(raw))return "";
 const n=raw.replace(/[OQ]/g,"0").replace(/[IL|]/g,"1").replace(/S/g,"5").replace(/B/g,"8").replace(/Z/g,"2").replace(/[^0-9]/g,"");
 return validCnpj(n)?n:"";
}
function candidateCnpj(key){
 const portions=(state.ocrRawPassages||[]).map(text=>key==="cnpjComercial"?str(text).split(/COMERCIALIZADO\s+POR/i)[1]?.split(/PRODUZIDO\s+POR|RASTREABILIDADE/i)[0]:str(text).split(/PRODUZIDO\s+POR/i)[1]?.split(/COMERCIALIZADO\s+POR|RASTREABILIDADE/i)[0]);
 const vals=distinct(portions.map(cnpjVisualCandidate));
 return vals.length===1&&!validCnpj(state.fields[key])?vals[0]:"";
}
function validCnpj(raw){
 const n=digits(raw);if(n.length!==14||/^(\d)\1+$/.test(n))return false;
 const check=(limit)=>{let sum=0,weight=limit-7;for(let i=0;i<limit;i++){sum+=Number(n[i])*weight--;if(weight<2)weight=9;}let v=sum%11;return v<2?0:11-v;};
 return check(12)===Number(n[12])&&check(13)===Number(n[13]);
}
function parseTrace(value){
 const m=norm(value).replace(/[–—]/g,"-").replace(/\s/g,"").match(/^R-(\d{2})-([0-9A-Z_./]{1,40})-(\d{2})(\d{2})-([C58])-([A-Z0-9]{2,5})$/);
 return m?{year:m[1],areaValve:m[2],area:"",valve:"",day:m[3],month:m[4],method:m[5],variety:m[6]}:null;
}
// Somente referências inequívocas para o EAN e o cliente autorizam preenchimento automático.
function classFromCatalog(){
 const ean=digits(state.barcodeBars||state.fields?.barcode||"");
 if(!eanValid(ean)||!state.clientConfirmed||!state.identity.client)return "";
 const rows=catalog.filter(x=>x.barcode===ean&&catalogClient(x.client)===catalogClient(state.identity.client));
 const values=distinct(rows.map(x=>x.klass));
 return rows.length&&rows.every(x=>!!x.klass)&&values.length===1?values[0]:"";
}
function effectiveClass(){return classFromCatalog()||state.expected.klass||"";}
// O modelo de caixa e o código de rastreabilidade devem concordar antes de dispensar a pesagem.
function modelMethod(){
 if(category()!=="box")return "";
 const model=state.detected?.boxModel,track=parseTrace(state.fields?.rastreio||"");
 const expected=model?.weight==="50"?"5":model?.weight==="80"?"8":"";
 return expected&&track?.method===expected?expected:"";
}
function effectiveMethod(){return state.expected.method||modelMethod();}
function expectedCode(){
 const x=state.expected,unit=category()==="unit",box=category()==="box",method=effectiveMethod();
 if(!(unit||box))return "";
 const full=norm(x.raw||"").replace(/\s/g,"");
 if(full){
  if(!parseTrace(full))return "";
  return unit?full.replace(/-([C58])-([A-Z0-9]{2,5})$/,"-*-$2"):full;
 }
 if(!x.year||!x.area||!x.valve||!x.day||!x.month||!x.variety||(box&&!method))return "";
 return "R-"+x.year+"-"+norm(x.area).replace(/[^A-Z0-9_./]/g,"")+norm(x.valve).replace(/[^A-Z0-9_./]/g,"")+"-"+x.day+x.month+"-"+(unit?"*":method)+"-"+x.variety;
}
function codeMatchesReference(reference,printed){
 const expected=norm(reference).replace(/\s/g,""),actual=norm(printed).replace(/\s/g,"");
 if(!expected||!actual)return false;
 if(!expected.includes("-*-"))return expected===actual;
 const ref=expected.match(/^R-(\d{2})-([0-9A-Z_./]{1,40})-(\d{4})-\*-([A-Z0-9]{2,5})$/);
 const code=parseTrace(actual);
 return !!(ref&&code&&ref[1]===code.year&&ref[2]===code.areaValve&&ref[3]===code.day+code.month&&ref[4]===code.variety);
}
function expectedVariety(){
 const raw=parseTrace(state.expected.raw||"");
 const code=raw?.variety||state.expected.variety;
 return code?varieties.find(x=>x[2]===code)?.[0]||"":"";
}
function getEAN(raw){
 const text=str(raw);
 const excluded=new Set((state.entities||[]).flatMap(e=>[digits(e.ggn),digits(e.gln)]).filter(Boolean));
 for(const m of text.matchAll(/\b(?:GGN|GLN|GLOBAL\s*G\.?A\.?P\.?|CNPJ|CPF)\s*[:#-]?\s*([0-9][0-9.\/ \t-]{10,25})/gi))excluded.add(digits(m[1]));
 const explicit=[...text.matchAll(/\bEAN(?:\s*-?13)?\s*[:#-]?\s*([0-9][0-9 \t-]{12,23})/gi)].map(m=>digits(m[1])).filter(x=>eanValid(x)&&!excluded.has(x));
 const plain=text.replace(/\b(?:GGN|GLN|GLOBAL\s*G\.?A\.?P\.?|CNPJ|CPF)\s*[:#-]?\s*[0-9][0-9.\/ \t-]{10,25}/gi," ");
 const codes=distinct((plain.match(/(?<![\d.\/])(?:\d[ \t-]*){13}(?![\d.\/])/g)||[]).map(digits)).filter(x=>eanValid(x)&&!excluded.has(x));
 const known=codes.filter(x=>catalog.some(p=>p.barcode===x));
 const box=/\b(?:PRODUZIDO\s+POR|COMERCIALIZADO\s+POR|CNPJ|GGN|GLN|(?:MEI|EX)\s*-?\s*(?:PA|V|P)(?:50|80))\b/i.test(norm(text));
 return explicit.length===1?explicit[0]:known.length===1?known[0]:!box&&codes.length===1?codes[0]:"";
}
function labelSections(raw){
 const text=str(raw);
 const part=(start,stop)=>text.match(start)?.[1]?.split(stop)[0]||"";
 return {producer:part(/(?:PRODUZIDO\s+POR|PRODUTOR)\s*[:\-]?\s*([\s\S]*)/i,/COMERCIALIZADO\s+POR|RASTREABILIDADE/i),merchant:part(/COMERCIALIZADO\s+POR\s*[:\-]?\s*([\s\S]*)/i,/PRODUZIDO\s+POR|RASTREABILIDADE/i)};
}
function printedEntityName(part){
 const value=str(part).split(/\b(?:CNPJ|CPF|GGN|GLN|ENDERE[CÇ]O|CEP|RODOVIA|BR\s*-?\s*\d{2,3}|KM\s*\d+|RUA|ESTRADA|ZONA RURAL|LOCALIZA[CÇ][AÃ]O|I\.?E\.?)\b/i)[0].replace(/\s+/g," ").trim();
 return /[A-Za-zÀ-ÿ]{3}/.test(value)?value.slice(0,180):"";
}
function printedAddress(part){
 const lines=str(part).split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 return lines.filter(x=>/\b(?:BR\s*-?\s*\d{2,3}|KM\s*[:.-]?\s*\d+|RODOVIA|RUA|ESTRADA|ENDERE[CÇ]O|ZONA RURAL|CASA NOVA|PETROLINA|JUAZEIRO|IBIAPINA|SANTA MARIA DA BOA VISTA|PROJETO|LOTE)\b/i.test(x)&&!/^\s*(?:CNPJ|GGN|GLN|LOCALIZA[CÇ][AÃ]O)\b/i.test(x)).map(x=>x.split(/\b(?:CEP|CNPJ|GGN|GLN|LOCALIZA[CÇ][AÃ]O)\s*[:\-]?/i)[0].trim()).filter(Boolean).join(" · ").slice(0,240);
}
function printedGeo(part){
 return str(part).match(/LOCALIZA[CÇ][AÃ]O\s+GEOGR[AÁ]FICA\s*[:\-]?\s*([0-9°º'’′"”“″\sSNWEO.,+-]{9,80})/i)?.[1]?.trim()||"";
}
function extract(raw,barcode){
 const n=norm(raw), b=barcode||getEAN(raw);
 const matches=catalog.filter(x=>x.barcode===b);
 const candidateClients=distinct(matches.map(x=>x.client));
 const rawWords=distinct(clients.filter(x=>x[2].some(a=>a&&n.includes(norm(a)))).map(x=>x[0]));
 // EXPOFRUT pode aparecer apenas como comerciante, sem ser o cliente da marca.
 const words=rawWords.filter(x=>x!=="expofrut"||!n.includes("COMERCIALIZADO POR")||candidateClients.length===1&&candidateClients[0]==="expofrut");
 const agreed=candidateClients.filter(x=>words.includes(x));
 const foundClient=agreed.length===1?agreed[0]:words.length===1?words[0]:candidateClients.length===1?candidateClients[0]:"";
 const traceMatch=str(raw).match(/\bR[\s\-–—]*(\d{2})[\s\-–—]*([0-9A-Za-z_./]{2,40})[\s\-–—]*(\d{4})[\s\-–—]*([C58])[\s\-–—]*([A-Za-z0-9]{2,5})\b/i);
 const trace=traceMatch?"R-"+traceMatch[1]+"-"+traceMatch[2].toUpperCase()+"-"+traceMatch[3]+"-"+traceMatch[4].toUpperCase()+"-"+traceMatch[5].toUpperCase():"";
 const track=parseTrace(trace),group=matches.filter(x=>!foundClient||x.client===catalogClient(foundClient));
 const wordVar=varieties.filter(v=>v[3].some(alias=>n.includes(norm(alias)))||
   (v[0]==="vitoria"&&/\bVITORIA\b/.test(n))||
   (v[0]==="isis"&&/\bISIS\b/.test(n)));
 const suffixVar=varieties.filter(x=>track&&x[2]===track.variety);
 const modelVarMatch=n.match(/\b(?:MEI|EX)\s*[-]?\s*(?:PA|V|P)(?:50|80)([A-Z]{2,3})(?:10|20|21)\b/);
 const modelVar=varieties.filter(v=>modelVarMatch&&v[2]===modelVarMatch[1]);
 const catalogVar=distinct(group.map(x=>x.variety));
 const observedVars=distinct([...wordVar,...suffixVar,...modelVar].map(x=>x[0]));
 const variety=observedVars.length===1?observedVars[0]:observedVars.length===0&&catalogVar.length===1?catalogVar[0]:"";
 const varietySource=observedVars.length===1?"Texto ou código impresso":variety?"Código de barras cadastrado":"";
 let klass="";
 if(/\bEXTRA\s*A\b|\bHAPPY\s*TREE\b/.test(n))klass="Happy Tree / Extra A";
 else if(/\bCAMPESITA\b/.test(n))klass="Campesita";
 else if(/\b(?:CLASSE|CLASSIFICACAO)\s*[:=-]?\s*EXTRA\b/.test(n))klass="Extra";
 else if(/\b(?:CLASSE|CLASSIFICACAO)\s*[:=-]?\s*SELECIONAD[AO]S?\b/.test(n)||/\bSELECIONADA\b/.test(n))klass="Selecionada";
 else if(/\bSABOR\b/.test(n))klass="Sabor";
 else if(/\bEXPORTACAO\b/.test(n))klass="Exportação";
 else if(/\bEXTRA\b/.test(n))klass="Extra";
 // Classe não lida na foto permanece ausente, mesmo quando o catálogo possui uma referência.
 const printedWeight=str(raw).match(/\b(?:PESO\s*(?:L[IÍ]QUIDO)?\s*[:=]?\s*)?(\d{1,4}(?:[,.]\d{1,2})?)\s*(KG|G)\b/i);
 const codeWeights=distinct(group.map(x=>x.weight));
 const weightPhoto=printedWeight?printedWeight[1].replace(".",",")+" "+printedWeight[2].toLowerCase():"";
 const weightCatalog=codeWeights.length===1&&codeWeights[0]?codeWeights[0]+" g":"";
 const peso=weightPhoto||weightCatalog;
 const classCode=n.match(/\b(MEI|EX)\s*[-]?\s*(PA|V|P)(50|80)([A-Z]{2,3})(10|20|21)\b/);
 let kind="";
 const explicitCinta=/\bCINTA\b/.test(n),explicitCumbuca=/\bCUMBUCA\b/.test(n);
 const printedCnpj=/\bCNPJ\b/.test(n),printedGgn=/\bGGN\b/.test(n);
 const boxEvidence=!!printedCnpj||!!printedGgn||/\b(?:PRODUZIDO POR|COMERCIALIZADO POR|GGN|GLN|CNPJ)\b/.test(n)||(/\bCAIXA\b|\b(?:5|8)\s*KG\b/.test(n)&&!explicitCumbuca);
 const wG=/\b250\s*G\b/.test(n)?"250":/\b500\s*G\b/.test(n)?"500":/^\d{3} G$/i.test(peso)?digits(peso):"";
 const catalogKind=distinct(group.map(x=>x.kind));
 if(explicitCinta&&wG)kind="cinta"+wG;
 else if(explicitCumbuca&&wG)kind="cumbuca"+wG;
 else if(classCode)kind=classCode[5]==="10"?"sacola":"caixa";
 else if(/\bSACOLA\b/.test(n)&&!explicitCumbuca)kind="sacola";
 else if(boxEvidence)kind="caixa";
 else if(/\bSELO\b/.test(n))kind="selo";
 else if(catalogKind.length===1&&catalogKind[0])kind=catalogKind[0];
 else if(wG&&b&&!printedCnpj&&!printedGgn)kind="cumbuca"+wG;
 else if(!boxEvidence&&b)kind=wG?"cumbuca"+wG:"cumbuca";
 else if(boxEvidence&&state.photoAspect>1.25)kind="caixa";
 const shapeSuggestion=Boolean(kind&&!boxEvidence&&!explicitCumbuca&&!explicitCinta&&!catalogKind.some(Boolean)&&!wG&&!b&&!/\bSELO\b/.test(n));
 // Códigos 20/21 identificam a embalagem, mas não comprovam o tamanho físico da etiqueta.
 const dateMatch=str(raw).match(/\b([0-3]?\d)[.\/-]([01]?\d)[.\/-]((?:20)?\d{2})\b/);
 const date=dateMatch?dateMatch[1].padStart(2,"0")+"/"+dateMatch[2].padStart(2,"0")+"/"+(dateMatch[3].length===2?"20"+dateMatch[3]:dateMatch[3]):track?track.day+"/"+track.month+"/20"+track.year:"";
 const lot=str(raw).match(/\b(?:LOTE|LOT)\s*[:#-]?\s*([0-9A-Z./-]{2,24})\b/i)?.[1]||"";
 const cnpjPattern=/\bCNPJ\s*[:#-]?\s*([0-9][0-9.\/ \t-]{10,25})/gi;
 const candidates=[...str(raw).matchAll(cnpjPattern)].map(x=>digits(x[1]));
 const sections=labelSections(raw),producedSection=sections.producer,companySection=sections.merchant;
 const producerCnpj=digits(producedSection.match(cnpjPattern)?.[0]||"");
 const companyCnpj=digits(companySection.match(cnpjPattern)?.[0]||"");
 const numberAfter=(segment,label)=>{
  const expression=new RegExp("\\b"+label+"\\s*[:#-]?\\s*([0-9][0-9 \\t.\\/-]{9,22})","i");
  return digits(segment.match(expression)?.[1]||"");
 };
 const ggnProdutor=numberAfter(producedSection,"GGN"),ggnComercial=numberAfter(companySection,"GGN");
 const glnProdutor=numberAfter(producedSection,"GLN"),glnComercial=numberAfter(companySection,"GLN");
 const emailOf=part=>str(part).match(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i)?.[0]||"";
 const siteOf=part=>str(part).match(/\b(?:https?:\/\/|www\.)[A-Z0-9.-]+\.[A-Z]{2,}(?:\/[^\s]*)?/i)?.[0]||"";
 const ieOf=part=>digits(str(part).match(/\b(?:I\.?\s*E\.?|INSCRI[CÇ][AÃ]O\s+ESTADUAL)\s*[:#-]?\s*([0-9.\/-]{5,20})/i)?.[1]||"");
 const cepOf=part=>digits(str(part).match(/\bCEP\s*[:#-]?\s*(\d{5}[-\s]?\d{3})/i)?.[1]||"");
 const cnpj=producerCnpj||(candidates.length===1&&!companySection?candidates[0]:"");
 const ggn=str(raw).match(/\b(?:GGN|GLOBALGAP|GLOBAL\s*G\.?A\.?P\.?)\s*[:#-]?\s*([0-9][0-9 \t-]{10,20})/i)?.[1]||"";
 const ggnNumber=digits(ggn);
 const producer=producers.find(p=>producedSection&&norm(producedSection).includes(norm(p[0])))||producers.find(p=>p[1]&&digits(cnpj)===p[1])||producers.find(p=>p[2]&&ggnNumber===p[2])||(!companySection?producers.find(p=>n.includes(norm(p[0]))):null)||null;
 const commer=producers.find(p=>companySection&&norm(companySection).includes(norm(p[0])))||null;
 const refWeight=classCode?classCode[3]==="50"?"5 kg":classCode[3]==="80"?"8 kg":"":"";
 const boxModel=classCode?{market:classCode[1],color:classCode[2],weight:classCode[3],variety:classCode[4],package:classCode[5],code:classCode[0]}:null;
 return {
  detectedClient:foundClient,codeClients:candidateClients,wordClients:words,identity:{kind,variety,klass},
  fields:{barcode:b,rastreio:trace,data:date,lote:lot,peso,produto:group.length===1?group[0].product:"",cnpj:cnpj?digits(cnpj):"",cnpjComercial:companyCnpj,ggn:ggnProdutor||(!companySection?ggnNumber:""),ggnComercial,gln:glnProdutor,glnComercial,ieProdutor:ieOf(producedSection),ieComercial:ieOf(companySection),emailProdutor:emailOf(producedSection),emailComercial:emailOf(companySection),siteProdutor:siteOf(producedSection),siteComercial:siteOf(companySection),cepProdutor:cepOf(producedSection),cepComercial:cepOf(companySection),produtor:printedEntityName(producedSection),comercializado:printedEntityName(companySection),enderecoProdutor:printedAddress(producedSection),enderecoComercial:printedAddress(companySection),geoProdutor:printedGeo(producedSection),geoComercial:printedGeo(companySection)},
  sources:{barcode:b?"Foto / código de barras":"",rastreio:trace?"Foto":"",peso:weightPhoto?"Foto":weightCatalog?"Catálogo":"",data:dateMatch?"Foto":track?"Código de rastreabilidade":"",cnpj:cnpj?"Foto":"",ggn:ggnNumber?"Foto":"",produto:group.length===1?"Catálogo":""},
  producer,commer,weightPhoto,weightCatalog,refWeight,boxModel,packedKindCode:classCode?.[5]||"",track,printedDate:dateMatch?date:"",matches,barcodeClients:candidateClients,clientAmbiguous:candidateClients.length>1&&agreed.length!==1,kindConfidence:shapeSuggestion?"low":"high",printedNameVariety:wordVar.length===1?wordVar[0][0]:"",varietySource
 };
}
function canonicalCoordinates(value){
 const normalized=norm(value).replace(/[’‘′]/g,"'").replace(/[“”″]/g,'"');
 const matches=[...normalized.matchAll(/(\d{1,3})\s*[°º]\s*(\d{1,2})\s*'?\s*(\d{1,2})\s*"?\s*([NSEWO])/g)];
 if(matches.length!==2)return null;
 const pieces=matches.map(m=>({degree:Number(m[1]),minute:Number(m[2]),second:Number(m[3]),direction:m[4]==="O"?"W":m[4]}));
 const lat=pieces[0],long=pieces[1];
 if(!["N","S"].includes(lat.direction)||!["E","W"].includes(long.direction)||
    lat.degree>90||long.degree>180||pieces.some(x=>x.minute>=60||x.second>=60))return null;
 return pieces.map(p=>[p.degree,p.minute,p.second,p.direction].join(":")).join("|");
}
function registryAudit(){
 const out=[],f=state.fields,rows=state.entities;
 const add=(type,title,body,reference="DOC.CQ.056")=>out.push({type,title,body,reference});
 if(!state.photo)return {rows:out,producer:null,merchant:null};
 if(!state.refsLoaded){add("confirmar","Base de produtores","Consulta privada indisponível; não foi possível comparar GGN, CNPJ e endereços.");return {rows:out,producer:null,merchant:null};}
 const full=state.text||"";
 // Usar a região cuja seção do produtor/comercializador foi lida mais completamente.
 // Nunca combinar números de duas empresas em uma única referência.
 const scoreSection=part=>{
  const n=norm(part);
  let score=Math.min(220,n.length)/20;
  for(const tag of ["CNPJ","GGN","GLN","CEP","LOCALIZACAO","ENDERECO","RODOVIA","LOTE","PROJETO"])
   if(n.includes(tag))score+=5;
  score+=(n.match(/\d/g)||[]).length/12;
  return score;
 };
 const part=(pattern,stop)=>{
  const reads=state.ocrRawPassages?.length?state.ocrRawPassages:[full];
  const candidates=reads.map(raw=>raw.match(pattern)?.[1]?.split(stop)[0]||"").filter(Boolean);
  return candidates.sort((a,b)=>scoreSection(b)-scoreSection(a))[0]||full.match(pattern)?.[1]?.split(stop)[0]||"";
 };
 const produced=part(/(?:PRODUZIDO\s+POR|PRODUTOR)\s*[:\-]?\s*([\s\S]*)/i,/COMERCIALIZADO\s+POR|RASTREABILIDADE|C[ÓO]DIGO\s+DE\s+BARRAS/i);
 const marketed=part(/COMERCIALIZADO\s+POR\s*[:\-]?\s*([\s\S]*)/i,/PRODUZIDO\s+POR|RASTREABILIDADE/i);
 const entityName=(fragment,e)=>{
  if(!fragment)return false;
  const clean=v=>norm(v).replace(/[^A-Z0-9_./]/g,"");
  const needle=clean(e.name),hay=clean(fragment);
  return needle.length>=10&&hay.includes(needle);
 };
 const producers=rows.filter(x=>x.kind==="producer");
 const merchants=rows.filter(x=>x.kind==="commercial"||x.kind==="producer");
 const sameGGN=digits(f.ggn)?producers.filter(p=>p.ggn===digits(f.ggn)):[];
 const sameCNPJ=digits(f.cnpj)?producers.filter(p=>p.cnpj===digits(f.cnpj)):[];
 const named=f.produtor?producers.filter(e=>entityName(f.produtor,e)):[];
 const choose=(set)=>set.length===1?set[0]:null;
 const producer=choose(named)||choose(sameCNPJ)||choose(sameGGN)||null;
 const ref=e=>"DOC.CQ.056, p. "+e.source_page;
 const compare=(key,label,read,expected,entity)=>{
  if(!expected)return;
  if(!read)return;
  if(digits(read)===digits(expected))add("ok",label,entity.name+" · "+digits(read)+" confere com a referência.",ref(entity));
  else add("atencao",label,"Lido: "+digits(read)+" · cadastrado para "+entity.name+": "+digits(expected)+". Confira o número impresso.",ref(entity));
 };
 if(!f.ggn&&/\bGGN\b/i.test(produced))add("confirmar","GGN do produtor","Há indicação de GGN do produtor, mas os 13 dígitos não foram reconhecidos.");
 if(f.ggn){
  if(sameGGN.length>1&&!choose(named)&&!choose(sameCNPJ))add("confirmar","GGN compartilhado","O mesmo GGN está associado a "+sameGGN.map(x=>x.name).join(" / ")+". A numeração sozinha não identifica um produtor exclusivo.");
  else if(!sameGGN.length&&!producer)add("confirmar","GGN sem referência","O número "+digits(f.ggn)+" não consta nos registros atualmente disponíveis; não foi considerado incorreto por ausência de cadastro.");
  else if(producer?.ggn)compare("ggn","GGN do produtor",f.ggn,producer.ggn,producer);
 }
 if(!f.cnpj&&/\bCNPJ\b/i.test(produced))add("confirmar","CNPJ do produtor","O documento menciona CNPJ, mas não foi possível ler o número completo.");
 if(f.cnpj){
  if(producer?.cnpj)compare("cnpj","CNPJ do produtor",f.cnpj,producer.cnpj,producer);
  else if(sameCNPJ.length===1)add("ok","CNPJ do produtor","Número reconhecido para "+sameCNPJ[0].name+".",ref(sameCNPJ[0]));
  else if(!sameCNPJ.length)add("confirmar","CNPJ do produtor","Número lido, mas o cadastro consultado não permite confirmar o titular.");
 }
 if(producer){
  add(f.produtor?(entityName(f.produtor,producer)?"ok":"atencao"):"confirmar","Produtor identificado",f.produtor?"Impresso: "+f.produtor+" · cadastro: "+producer.name:"Nome não lido; identificador associado a "+producer.name+".",ref(producer));
  if(f.ggn&&producer.ggn&&producer.ggn!==digits(f.ggn)&&sameGGN.length>0)add("atencao","Produtor e GGN","O GGN encontrado pertence a outra referência, diferente do produtor identificado pelo CNPJ ou nome.",ref(producer));
 }
 const merchantByCnpj=digits(f.cnpjComercial)?merchants.filter(e=>e.cnpj===digits(f.cnpjComercial)):[];
 const namedMerchant=f.comercializado?merchants.filter(e=>entityName(f.comercializado,e)):[];
 const merchant=choose(namedMerchant)||choose(merchantByCnpj)||null;
 if(f.cnpjComercial){
  if(merchant?.cnpj)compare("cnpjComercial","CNPJ do comerciante",f.cnpjComercial,merchant.cnpj,merchant);
  else add("confirmar","CNPJ do comerciante","Número lido, mas não foi possível confirmar a empresa responsável na base.");
 }
 if(merchant)add(f.comercializado?(entityName(f.comercializado,merchant)?"ok":"atencao"):"confirmar","Comercializado por",f.comercializado?"Impresso: "+f.comercializado+" · cadastro: "+merchant.name:"Nome não lido; identificador associado a "+merchant.name+".",ref(merchant));
 if(producer){
  if(!f.cnpj&&/\bCNPJ\b/i.test(produced))add("confirmar","CNPJ do produtor","O CNPJ aparece impresso, mas o OCR não identificou os dígitos completos.",ref(producer));
  if(!f.ggn&&/\bGGN\b/i.test(produced))add("confirmar","GGN do produtor","O GGN aparece impresso, mas os dígitos não foram lidos com segurança.",ref(producer));
 }
 if(merchant){
  if(!f.cnpjComercial&&/\bCNPJ\b/i.test(marketed))add("confirmar","CNPJ do comerciante","O CNPJ está na etiqueta, mas não foi lido integralmente.",ref(merchant));
  if(f.ggnComercial&&merchant.ggn)compare("ggnComercial","GGN comercial",f.ggnComercial,merchant.ggn,merchant);
  else if(f.ggnComercial)add("confirmar","GGN comercial","Número impresso, mas o cadastro consultado não contém GGN comercial para conferir.",ref(merchant));
 }
 // Campos impressos sem referência específica não recebem aprovação automática.
 for(const [label,field] of [
  ["Inscrição estadual do produtor","ieProdutor"],
  ["Inscrição estadual do comercializador","ieComercial"],
  ["E-mail do produtor","emailProdutor"],
  ["E-mail comercial","emailComercial"],
  ["Site do produtor","siteProdutor"],
  ["Site comercial","siteComercial"]
 ]){
  if(f[field])add("confirmar",label,"Lido na etiqueta: "+f[field]+". A base documental disponível não possui campo homologado para confirmar essa informação.");
 }
 const compareGLN=(name,read,entity)=>{
  if(!read)return;
  if(digits(read).length!==13){add("atencao",name,"O identificador possui "+digits(read).length+" dígitos; confira se foram impressos 13.",entity?ref(entity):"DOC.CQ.056");return;}
  if(entity?.gln){
    if(digits(entity.gln)===digits(read))add("ok",name,"GLN "+read+" coincide com "+entity.name+".",ref(entity));
    else add("atencao",name,"GLN impresso "+read+" não corresponde ao cadastro "+entity.gln+" de "+entity.name+".",ref(entity));
  }else add("confirmar",name,"GLN "+read+" identificado, mas não há número GLN aprovado no cadastro para comparação. Não foi liberado automaticamente.",entity?ref(entity):"DOC.CQ.056");
 };
 compareGLN("GLN do produtor",f.gln,producer);
 compareGLN("GLN do comerciante",f.glnComercial,merchant);
 const geoContent=(block)=>norm(block).match(/LOCALIZACAO\s+GEOGRAFICA\s*[:\-]?\s*([0-9°º'’′"”“″\sSNWEO.,+-]{9,80})/)?.[1]||"";
 // Comparar números E hemisférios: a mesma sequência de dígitos com N/S ou E/W trocados é divergência.
 for(const [who,block,entity] of [["produtor",produced,producer],["comerciante",marketed,merchant]]){
  const geoPrinted=/LOCALIZA(?:C|Ç)(?:A|Ã)O\s+GEOGRAFICA/i.test(norm(block));
  if(!geoPrinted)continue;
  if(!entity?.geo_location){add("confirmar","Coordenadas do "+who,"A etiqueta contém coordenadas geográficas, mas o cadastro da empresa não possui uma referência para confirmá-las.",entity?ref(entity):"Cadastro institucional");continue;}
  const read=(who==="produtor"?f.geoProdutor:f.geoComercial)||geoContent(block),actual=canonicalCoordinates(read),reference=canonicalCoordinates(entity.geo_location);
  if(actual&&reference&&actual===reference)
   add("ok","Coordenadas do "+who,"Graus, minutos, segundos e hemisférios coincidem com a referência de "+entity.name+".",ref(entity));
  else if(actual&&reference)
   add("atencao","Coordenadas do "+who,"Lido: "+read.trim()+" · cadastrado para "+entity.name+": "+entity.geo_location+". Confira os hemisférios e os números.",ref(entity));
  else
   add("confirmar","Coordenadas do "+who,"A localização geográfica não foi lida integralmente em graus, minutos, segundos e hemisférios; não pode ser aprovada.",ref(entity));
 }

 const cep=v=>digits((str(v).match(/(?:CEP)\s*[:\-]?\s*(\d{5}[-\s]?\d{3})/i)||[])[1]||"");
 for(const [label,partText,entity] of [["CEP do produtor",produced,producer],["CEP do comerciante",marketed,merchant]]){
  const read=(label.includes("produtor")?f.cepProdutor:f.cepComercial)||cep(partText),reference=entity?cep(entity.address):"";
  if(!reference||!read)continue;
  add(read===reference?"ok":"atencao",label,read===reference?"CEP "+read+" confere com o endereço de "+entity.name+".":"Lido: "+read+" · referência de "+entity.name+": "+reference+".",ref(entity));
 }
 const cities=["CASA NOVA","PETROLINA","JUAZEIRO","IBIAPINA","SANTA MARIA DA BOA VISTA"];
 for(const [label,block,entity] of [["Endereço do produtor",produced,producer],["Endereço do comerciante",marketed,merchant]]){
  if(!entity?.address||!block)continue;
  const expectedCity=cities.find(x=>norm(entity.address).includes(x));
  const readCities=cities.filter(x=>norm(block).includes(x));
  if(expectedCity&&readCities.length===1){
   add(readCities[0]===expectedCity?"ok":"atencao",label,
   readCities[0]===expectedCity?"Município impresso coincide com "+entity.name+".":"Município lido: "+readCities[0]+"; cadastro de "+entity.name+": "+expectedCity+".",ref(entity));
  }else if(/(?:ENDERECO|ENDEREÇO|END:|CEP:)/i.test(block)&&!cep(block)){
   add("confirmar",label,"Endereço presente, mas sem leitura confiável para comparação.",ref(entity));
  }
 }
 const normalizeAddress=v=>norm(v)
  .replace(/\bBR\s*[-–]?\s*(\d{2,3})/g,"BR $1")
  .replace(/\bKM\s*[-–]?\s*(\d+)/g,"KM $1")
  .replace(/[^A-Z0-9]+/g," ").replace(/\s+/g," ").trim();
 for(const [title,printed,entity] of [["Endereço completo do produtor",produced,producer],["Endereço completo do comerciante",marketed,merchant]]){
  const addressPrinted=/\b(?:END|ENDERECO|CEP|RUA|RODOVIA|BR\s*[-]?\s*\d{2,3}|LOTE|PROJETO|ESTRADA)\b/i.test(norm(printed));
  if(!addressPrinted)continue;
  if(!entity?.address){add("confirmar",title,"O endereço está impresso na etiqueta, mas ainda não existe endereço de referência cadastrado para comparar.",entity?ref(entity):"Cadastro institucional");continue;}
  const fieldKey=title.includes("produtor")?"enderecoProdutor":"enderecoComercial";
  const editedAddress=state.sources?.[fieldKey]==="Confirmado visualmente pelo operador"?f[fieldKey]:"";
  const postalKey=title.includes("produtor")?"cepProdutor":"cepComercial";
  const addressEvidence=editedAddress?editedAddress+(f[postalKey]?" CEP "+f[postalKey]:""):printed;
  const expected=normalizeAddress(entity.address),actual=normalizeAddress(addressEvidence);
  const normalizedStop=new Set(["DE","DO","DA","DAS","DOS","NO","NA","EM","S","N","END","ENDERECO","BRASIL","CEP"]);
  const tokens=distinct(expected.split(" ").filter(x=>x.length>=3&&!normalizedStop.has(x)));
  const common=tokens.filter(x=>actual.split(" ").includes(x));
  const targetNums=distinct(expected.split(" ").filter(x=>/^\d{2,}$/.test(x)));
  const shownNums=actual.split(" ");
  const matchedNums=targetNums.every(x=>shownNums.includes(x));
  const taggedNumber=(v,label)=>{
   const pattern=new RegExp("\\b"+label+"\\s*[:#º°N.,-]*\\s*(\\d{1,5})","i");
   return norm(v).match(pattern)?.[1]||"";
  };
  const markers=[["KM","KM"],["LOTE","LOTE"],["N(?:UMERO|RO)?","N(?:UMERO|RO)?"]];
  const edited=title.includes("produtor")?f.enderecoProdutor:f.enderecoComercial;
  const manual=state.sources?.[title.includes("produtor")?"enderecoProdutor":"enderecoComercial"]==="Confirmado visualmente pelo operador";
  const discrepancy=markers.map(([label,pattern])=>({label,expected:taggedNumber(entity.address,pattern),observed:taggedNumber(manual?edited:printed,pattern)}))
   .find(x=>x.expected&&x.observed&&x.expected!==x.observed);
  if(discrepancy){const passages=(state.ocrRawPassages||[]).map(x=>labelSections(x)[title.includes("produtor")?"producer":"merchant"]);const corroborated=manual||passages.filter(x=>taggedNumber(x,discrepancy.label)===discrepancy.observed).length>=2;add(corroborated?"atencao":"confirmar",title,discrepancy.label+" lido: "+discrepancy.observed+" · "+discrepancy.label+" cadastrado: "+discrepancy.expected+(corroborated?".":". Confirme o número na foto."),ref(entity));continue;}

  if(!addressEvidence||!/(?:END|ENDERECO|CEP|RUA|RODOVIA|BR|LOTE|PROJETO|FAZENDA)/i.test(norm(addressEvidence))){
   add("confirmar",title,"O endereço não foi reconhecido integralmente na foto para comparação com o cadastro.",ref(entity));continue;
  }
  if(matchedNums&&tokens.length>=3&&common.length===tokens.length){
   add("ok",title,"Endereço impresso compatível com a referência de "+entity.name+".",ref(entity));
  }else{
   const postal=cep(addressEvidence),known=cep(entity.address);
   if(postal&&known&&postal!==known)add("atencao",title,"CEP impresso "+postal+" difere de "+known+" no cadastro de "+entity.name+".",ref(entity));
   else add("confirmar",title,"O endereço não pôde ser conferido por completo. Confira rua/rodovia, número ou lote, localidade e CEP de "+entity.name+".",ref(entity));
  }
 }
 return {rows:out,producer,merchant};
}
function computeIssues(){
 const out=[],add=(type,title,body)=>out.push([type,title,body]);
 const detected=state.detected,f=state.fields,x=state.expected,chosen=state.identity.client,real=detected?.detectedClient||"";
 if(!state.photo)return out;
 if(!chosen||!state.clientConfirmed)add("confirmar","Cliente","Selecione ou confirme o cliente que receberá a etiqueta.");
 if(real&&chosen&&state.clientConfirmed&&chosen!==real){
  const certain=detected.wordClients.length===1||detected.codeClients.length===1;
  add(certain?"atencao":"confirmar","Cliente divergente","O cliente selecionado é "+nameOf(clients,chosen)+", mas a identificação da foto sugere "+nameOf(clients,real)+".");
 }
 const ownersEAN=distinct(catalog.filter(item=>item.barcode===digits(f.barcode||"")).map(item=>item.client));
 const clientEANAuthorized=chosen&&state.clientConfirmed&&ownersEAN.includes(catalogClient(chosen));
 // EAN compartilhado é permitido; a ordem de produção identifica o destino.
 if(!real&&detected?.clientAmbiguous&&!clientEANAuthorized)add("confirmar","Cliente da ordem","O EAN é compartilhado por "+ownersEAN.map(k=>nameOf(clients,k)).join(" / ")+". Confirme qual é o cliente da ordem; isso não é defeito na etiqueta.");
 if(!real&&state.clientConfirmed&&!clientEANAuthorized)add("confirmar","Cliente não reconhecido na foto","O cliente foi informado, mas o catálogo e a imagem não permitem confirmar a correspondência.");
 if(detected?.wordClients?.length>1&&!detected.codeClients.length)add("confirmar","Marcas diferentes","A imagem contém nomes de mais de um cliente. Confira o modelo correto.");
 if(f.barcode&&!eanValid(f.barcode))add("atencao","Código de barras","O dígito verificador do EAN-13 não corresponde.");
 if(f.barcode&&chosen&&detected?.codeClients.length===1&&detected.codeClients[0]!==chosen&&detected.wordClients.length===0){
  add("confirmar","Referência comercial","O código está associado a outro cliente no catálogo, mas pode haver autorização para usar o código do produtor.");
 }
 if(!state.identity.kind)add("confirmar","Tipo de etiqueta","A foto não permite distinguir com segurança etiqueta de caixa e de cumbuca. Revise em «Corrigir leitura».");
 if(!state.identity.variety&&!expectedVariety())add("confirmar","Variedade","Não foi possível identificar a variedade na etiqueta.");
 const observed=f.rastreio,expected=expectedCode();
 if(!expected)add("confirmar","Rastreabilidade de referência","Selecione os segmentos da rastreabilidade real da produção para comparar com a foto.");
 if(expected&&!parseTrace(expected))add("atencao","Rastreabilidade informada","A combinação de segmentos não respeita o padrão registrado no manual.");
 if(expected&&!observed)add("confirmar","Rastreabilidade da foto","O código não foi lido com segurança; não é possível confirmar a correspondência.");
 if(expected&&observed&&norm(expected)!==norm(observed))add("atencao","Rastreabilidade divergente","Foto: "+observed+" · Referência informada: "+expected+".");
 if(f.rastreio&&detected.track){
  const variety=state.identity.variety||expectedVariety();
  const foundVar=varieties.find(v=>v[0]===variety)?.[2]||"";
  if(foundVar&&foundVar!==detected.track.variety)add("atencao","Sigla da variedade","A rastreabilidade apresenta "+detected.track.variety+"; a variedade identificada corresponde a "+foundVar+".");
 }
 if(state.identity.variety&&expectedVariety()&&state.identity.variety!==expectedVariety())add("atencao","Variedade de referência","A sigla selecionada na rastreabilidade não corresponde à variedade identificada na foto.");
 if(detected?.track&&(Number(detected.track.day)>31||Number(detected.track.day)<1||Number(detected.track.month)>12||Number(detected.track.month)<1))add("atencao","Data na rastreabilidade","A data lida apresenta dia ou mês inválido.");
 if(detected?.printedDate&&detected.track&&detected.printedDate!==detected.track.day+"/"+detected.track.month+"/20"+detected.track.year)add("atencao","Data da embalagem","A data impressa não coincide com o dia e mês codificados na rastreabilidade.");
 if(detected?.weightPhoto&&detected?.refWeight&&norm(detected.weightPhoto)!==norm(detected.refWeight))add("confirmar","Peso e identificação","O peso individual e o código da caixa representam grandezas diferentes. Confira o modelo correspondente.");
 if(category()==="unit"&&detected?.weightPhoto&&detected?.weightCatalog&&/\bG\b/i.test(detected.weightPhoto)&&norm(detected.weightPhoto.replace(",", "."))!==norm(detected.weightCatalog.replace(",",".")))add("atencao","Peso","O peso impresso difere do cadastrado para o código de barras.");
 if(detected?.packedKindCode&&["20","21"].includes(detected.packedKindCode)&&/^\d+ G$/i.test(norm(f.peso))){
   const w=digits(f.peso),expectedUnit=detected.packedKindCode==="20"?"500":"250";
   if(w!==expectedUnit)add("atencao","Tipo de embalagem","O código da embalagem indica "+expectedUnit+" g, mas o peso lido é "+w+" g.");
 }
 if(f.cnpj&&!validCnpj(f.cnpj))add("atencao","CNPJ","O CNPJ do produtor está incorreto: quantidade de dígitos ou verificadores não conferem.");
 if(f.cnpjComercial&&!validCnpj(f.cnpjComercial))add("atencao","CNPJ do comerciante","A numeração comercial não passou na validação.");
 if(f.ggn&&digits(f.ggn).length!==13)add("atencao","GGN","Foram lidos "+digits(f.ggn).length+" dígitos; a referência do manual utiliza 13. Confira dígitos extras ou ausentes.");
 if(/\bCNPJ\b/i.test(state.text)&&!f.cnpj&&!f.cnpjComercial)add("confirmar","CNPJ ilegível","Há referência a CNPJ na etiqueta, mas nenhum número foi identificado com segurança.");
 if(/\bGGN\b/i.test(state.text)&&!f.ggn)add("confirmar","GGN ilegível","Há referência a GGN, mas o número não foi recuperado com segurança.");
 if(!state.refsLoaded&&detected?.producer?.[1]&&f.cnpj&&f.cnpj!==detected.producer[1])add("atencao","CNPJ do produtor","O CNPJ reconhecido difere do cadastro de "+detected.producer[0]+" no DOC.CQ.056.");
 // A validação do CNPJ comercial já foi realizada acima.
 if(!state.refsLoaded&&detected?.commer?.[1]&&f.cnpjComercial&&f.cnpjComercial!==detected.commer[1])add("atencao","CNPJ do comerciante","CNPJ impresso diferente da referência para "+detected.commer[0]+".");
 if(!state.refsLoaded&&detected?.producer?.[2]&&f.ggn&&f.ggn!==detected.producer[2])add("atencao","GGN do produtor","O GGN reconhecido difere da referência de "+detected.producer[0]+" no DOC.CQ.056.");
 if(!state.refsLoaded&&(f.cnpj||f.ggn)&&!detected?.producer)add("confirmar","Cadastro do produtor","Identificação numérica detectada, mas não foi possível associá-la com segurança a um produtor do manual.");
 const relevantMatches=state.matches.filter(m=>m.client===chosen);
 const uniqueClass=distinct(relevantMatches.map(m=>m.klass));
 if(state.identity.klass&&uniqueClass.length===1&&uniqueClass[0]!==state.identity.klass)add("atencao","Classificação","A classe impressa difere do padrão cadastrado para o código e cliente selecionados.");
 if(!state.text&&!state.barcode)add("confirmar","Imagem","Nenhuma informação legível foi reconhecida. Fotografe novamente com melhor iluminação.");
 const registry=registryAudit();state.referenceChecks=registry.rows;state.referenceProducer=registry.producer;state.referenceMerchant=registry.merchant;
 for(const item of registry.rows)if(item.type!=="ok")out.push([item.type,item.title,item.body]); 
 return out;
}
const staticCatalogCount=catalog.length;
async function loadPatterns(){
 if(!ctx?.canAccess?.())return;
 try{
  const adapter=ctx,data=await adapter.api("patterns");if(ctx!==adapter||!adapter.canAccess())return;
  for(const p of Array.isArray(data.rows)?data.rows:[]){
   if(!eanValid(p.barcode)||!clients.some(x=>x[0]===p.client)||!kinds.some(x=>x[0]===p.label_kind)||!varieties.some(x=>x[0]===p.variety))continue;
   if(catalog.some(x=>x.barcode===p.barcode&&x.client===p.client&&x.variety===p.variety&&x.kind===p.label_kind&&x.klass===(p.label_class||"")))continue;
   catalog.push({barcode:p.barcode,client:p.client,product:p.product||"",variety:p.variety,color:"",
    weight:digits(p.weight).slice(0,4),kind:p.label_kind,klass:p.label_class||"",source:"Padrão validado no histórico"});
  }
  state.catalogLoaded=true;
 }catch{state.catalogLoaded=false;notice("Catálogo complementar temporariamente indisponível. A consulta local continua ativa.",true);}
 if(state.photo)showResult();
}
async function loadNotebookReferences(){
 if(!ctx?.canAccess?.())return;
 try{
  const adapter=ctx,response=await adapter.api("notebook_references");if(ctx!==adapter||!adapter.canAccess())return;
  state.notebookReferences=(Array.isArray(response.rows)?response.rows:[]).filter(x=>x.status==="historical_candidate"&&eanValid(x.barcode));
 }catch{state.notebookReferences=[];}
 if(state.photo&&state.scanCompleted)showResult();
}
async function loadEntities(){
 if(!ctx?.canAccess?.())return;
 try{const adapter=ctx,response=await adapter.api("references");if(ctx!==adapter||!adapter.canAccess())return;state.entities=Array.isArray(response.rows)?response.rows:[];state.refsLoaded=state.entities.length>0;}
 catch{state.entities=[];state.refsLoaded=false;notice("Base privada de produtores indisponível; dados institucionais não serão aprovados automaticamente.",true);}
 if(state.photo)showResult();
}
function drawCrop(){
 const stage=el("vl2-stage"),frame=el("vl2-frame");if(!stage||!frame)return;
 const sw=stage.clientWidth,sh=stage.clientHeight;if(!sw||!sh)return;
 const ratio=state.crop.ratio,sz=state.crop.scale;
 const w=Math.min(sw*sz,sh*sz*ratio),h=w/ratio;
 const x=Math.max(0,Math.min(sw-w,state.crop.cx*sw-w/2));
 const y=Math.max(0,Math.min(sh-h,state.crop.cy*sh-h/2));
 frame.style.cssText="width:"+w+"px;height:"+h+"px;left:"+x+"px;top:"+y+"px";
}
function frameBounds(){
 const stage=el("vl2-stage"),frame=el("vl2-frame");if(!stage||!frame)return null;
 return {x:frame.offsetLeft,y:frame.offsetTop,w:frame.offsetWidth,h:frame.offsetHeight,sw:stage.clientWidth,sh:stage.clientHeight};
}
function positionMode(mode){
 state.mode=mode;
 const empty=el("vl2-empty"),img=el("vl2-image"),video=el("vl2-video"),frame=el("vl2-frame"),cropping=el("vl2-crop-tools");
 if(empty)empty.hidden=mode!=="empty";
 if(img)img.hidden=!["crop","ready"].includes(mode);
 if(video)video.hidden=mode!=="camera";
 if(frame)frame.hidden=mode==="crop"?!state.cropActive:mode!=="camera";
 if(cropping)cropping.hidden=mode==="crop"?!state.cropActive:mode!=="camera";
 if(el("vl2-gallery-tools"))el("vl2-gallery-tools").hidden=!(["crop","ready"].includes(mode)&&!!state.sourceFile);
 if(el("vl2-analyze-full"))el("vl2-analyze-full").hidden=mode!=="crop"||!state.sourceFile;
 if(el("vl2-capture"))el("vl2-capture").hidden=mode!=="camera";
 if(el("vl2-capture-full"))el("vl2-capture-full").hidden=mode!=="camera";
 if(el("vl2-apply-crop"))el("vl2-apply-crop").hidden=mode!=="crop"||!state.cropActive;
 if(mode==="camera"||mode==="crop"&&state.cropActive)requestAnimationFrame(drawCrop);
}
function setPhoto(file){
 if(state.url)URL.revokeObjectURL(state.url);
 state.photo=file;state.url=URL.createObjectURL(file);
 const image=el("vl2-image");if(image){image.onload=fitGalleryImage;image.src=state.url;}
 positionMode("ready");
}
function photoFromCanvas(canvas){
 state.photoAspect=canvas.width/canvas.height;
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>{
  if(!blob)return reject(Error("Não foi possível recortar a imagem."));
  resolve(new File([blob],"etiqueta-"+Date.now()+".jpg",{type:"image/jpeg"}));
 },"image/jpeg",.98));
}
function cropCanvas(image,iw,ih){
 const frame=frameBounds();if(!frame)throw Error("Área de enquadramento indisponível.");
 const scale=state.mode==="camera"?Math.max(frame.sw/iw,frame.sh/ih):Math.min(frame.sw/iw,frame.sh/ih);
 const offsetX=(frame.sw-iw*scale)/2,offsetY=(frame.sh-ih*scale)/2;
 const sx=Math.max(0,(frame.x-offsetX)/scale),sy=Math.max(0,(frame.y-offsetY)/scale);
 const width=Math.max(1,Math.min(iw-sx,frame.w/scale)),height=Math.max(1,Math.min(ih-sy,frame.h/scale));
 const out=document.createElement("canvas"),factor=Math.min(1,3600/Math.max(width,height));
 out.width=Math.max(1,Math.round(width*factor));out.height=Math.max(1,Math.round(height*factor));
 out.getContext("2d").drawImage(image,sx,sy,width,height,0,0,out.width,out.height);
 return out;
}
async function finishCrop(){
 const item=state.sourceFile;if(!item||state.processing)return;
 state.processing=true;
 try{
  const bmp=await createImageBitmap(item);
  const canvas=cropCanvas(bmp,bmp.width,bmp.height);bmp.close?.();
  const file=await photoFromCanvas(canvas);
  setPhoto(file);await readPhoto();
 }catch(e){notice("Não foi possível recortar a foto. Escolha outra imagem.",true);}
 finally{state.processing=false;}
}

function invalidatePhotoReading(){
 state.sequence++;
 if(state.url){URL.revokeObjectURL(state.url);state.url=null;}
 state.photo=null;state.text="";state.barcode="";state.barcodeBars="";state.barcodePrinted="";state.barcodeRegion=null;state.codeEvidence=[];state.pairedEvidence=null;state.pairRequested=false;
 state.detected=null;state.fields={};state.sources={};state.matches=[];state.referenceChecks=[];
 state.referenceProducer=null;state.referenceMerchant=null;
 state.scanCompleted=false;state.ocrFailed=false;state.ocrConflicts=[];state.ocrPasses=0;state.ocrRawPassages=[];state.analysisError="";
 state.reviewRequested=false;state.reviewed=false;state.saved=false;state.kindConfirmed=false;state.traceVisualCheck="";state.classVisual=false;state.labelTint="";
 state.identity.kind="";state.identity.variety="";state.identity.klass="";
}
function fitGalleryImage(){
 const stage=el("vl2-stage"),image=el("vl2-image");
 if(!stage||!image||state.mode==="camera")return;
 const iw=image.naturalWidth,ih=image.naturalHeight;if(!iw||!ih)return;
 const available=stage.parentElement?.clientWidth||stage.clientWidth||400;
 const ratio=iw/ih,w=Math.max(1,Math.min(available,540*ratio)),h=w/ratio;
 stage.style.width=Math.round(w)+"px";stage.style.height=Math.round(h)+"px";stage.style.aspectRatio="auto";stage.style.maxHeight="none";
 if(state.cropActive)requestAnimationFrame(drawCrop);
}
function setGalleryPreview(file){
 if(state.sourceUrl)URL.revokeObjectURL(state.sourceUrl);
 state.sourceFile=file;state.sourceUrl=URL.createObjectURL(file);
 const img=el("vl2-image");if(img){img.onload=fitGalleryImage;img.src=state.sourceUrl;}
 positionMode("crop");
 if(el("vl2-crop-toggle"))el("vl2-crop-toggle").textContent=state.cropActive?"Cancelar recorte":"Recortar uma etiqueta";
}
async function rotateGallery(angle){
 if(!state.sourceFile||state.processing)return;state.processing=true;
 try{
  const bmp=await createImageBitmap(state.sourceFile,{imageOrientation:"from-image"});
  const canvas=document.createElement("canvas");canvas.width=bmp.height;canvas.height=bmp.width;
  const g=canvas.getContext("2d");g.translate(canvas.width/2,canvas.height/2);g.rotate(angle*Math.PI/180);
  g.drawImage(bmp,-bmp.width/2,-bmp.height/2);bmp.close?.();
  const file=await photoFromCanvas(canvas);
  state.crop={cx:.5,cy:.5,scale:.92,ratio:canvas.width/canvas.height};state.imageAngle=(state.imageAngle+angle+360)%360;
  state.cropActive=false;invalidatePhotoReading();setGalleryPreview(file);showResult();notice("Imagem girada. Use Analisar foto inteira para uma nova leitura.");
 }catch{notice("Não foi possível girar a fotografia.",true);}finally{state.processing=false;}
}
function toggleGalleryCrop(){
 if(!state.sourceFile)return;state.cropActive=!state.cropActive;invalidatePhotoReading();
 const img=el("vl2-image");if(state.cropActive&&img?.naturalWidth)state.crop={cx:.5,cy:.5,scale:.92,ratio:img.naturalWidth/img.naturalHeight};
 setGalleryPreview(state.sourceFile);showResult();if(state.cropActive)notice("Enquadre toda a etiqueta dentro da região marcada.");
}
async function analyzeGalleryFull(){
 if(!state.sourceFile||state.processing)return;state.processing=true;
 try{setPhoto(state.sourceFile);await readPhoto();}catch{notice("Não foi possível analisar a foto.",true);}finally{state.processing=false;}
}

async function useFile(file){
 if(!file||state.saving||state.sampleSaving)return;
 if(!/^image\/(jpeg|png|webp)$/i.test(file.type)||file.size>10*1024*1024){notice("Escolha imagem JPG, PNG ou WebP de até 10 MB.",true);return;}
 releasePhoto();resetScan();state.crop={cx:.5,cy:.5,scale:.92,ratio:1};state.cropActive=false;
 setGalleryPreview(file);showResult();
 notice("Foto recebida. Lendo automaticamente as etiquetas e seus códigos…");
 await analyzeGalleryFull();
}
function openDeviceCamera(){
 if(state.saving||state.sampleSaving)return;
 const native=el("vl2-native-camera");
 if(native&&(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"")||window.Capacitor?.isNativePlatform?.())){
  native.click();return;
 }
 void beginCamera();
}
async function beginCamera(){
 if(!navigator.mediaDevices?.getUserMedia){notice("Câmera integrada indisponível. Use «Escolher foto».",true);return;}
 stopCamera();releasePhoto();resetScan();
 try{
  cameraStream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{exact:"environment"},width:{ideal:4032},height:{ideal:3024}}});
 }catch{
  try{
   const devs=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==="videoinput");
   const back=devs.find(d=>/back|rear|traseira|environment|posterior/i.test(d.label));
   if(!back)throw Error("Sem traseira");
   cameraStream=await navigator.mediaDevices.getUserMedia({audio:false,video:{deviceId:{exact:back.deviceId}}});
  }catch{notice("Câmera traseira indisponível. Use «Escolher foto»; nenhuma câmera frontal foi aberta.",true);return;}
 }
 const track=cameraStream.getVideoTracks()[0],setting=track?.getSettings?.()||{};
 if(setting.facingMode==="user"||/front|frontal|selfie/i.test(track?.label||"")){
  stopCamera();notice("O aparelho tentou abrir a câmera frontal. Use uma foto feita pela câmera traseira.",true);return;
 }
 const stage=el("vl2-stage");if(stage){stage.style.width="";stage.style.height="";stage.style.aspectRatio="";stage.style.maxHeight="";}
 const video=el("vl2-video");if(!video){stopCamera();return;}
 video.srcObject=cameraStream;
 state.crop={cx:.5,cy:.5,scale:.85,ratio:1.5};positionMode("camera");
 try{await video.play();}catch{stopCamera();positionMode("empty");notice("Não foi possível iniciar a câmera traseira.",true);return;}
 showResult();
 notice("Para uma etiqueta, use o recorte; para caixa e cumbuca juntas, capture a foto inteira.");
}
async function captureCameraFull(){
 const video=el("vl2-video");
 if(!cameraStream||!video?.videoWidth||state.processing)return;
 state.processing=true;
 try{
  const canvas=document.createElement("canvas");
  canvas.width=video.videoWidth;canvas.height=video.videoHeight;
  canvas.getContext("2d").drawImage(video,0,0,canvas.width,canvas.height);
  const file=await photoFromCanvas(canvas);
  stopCamera();setPhoto(file);state.pairRequested=true;
  await readPhoto();
 }catch{notice("Não foi possível capturar as duas etiquetas. Refotografe com boa nitidez.",true);}
 finally{state.processing=false;}
}
async function captureCamera(){
 const video=el("vl2-video");if(!cameraStream||!video?.videoWidth||state.processing)return;
 state.processing=true;
 try{
  const canvas=cropCanvas(video,video.videoWidth,video.videoHeight);
  const file=await photoFromCanvas(canvas);
  stopCamera();setPhoto(file);await readPhoto();
 }catch{notice("A captura falhou. Confira o enquadramento e tente novamente.",true);}
 finally{state.processing=false;}
}
function limitWork(promise,ms,message){
 let timer=null;
 const timed=new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(message||"O processamento excedeu o tempo permitido.")),ms);});
 return Promise.race([Promise.resolve(promise),timed]).finally(()=>clearTimeout(timer));
}
let cachedOCRWorker=null,pendingOCRWorker=null;
async function ensureOCR(){
 if(window.Tesseract?.createWorker)return;
 const load=async()=>{
  let tag=document.querySelector('script[data-vl2-ocr]');
  if(tag&&tag.dataset.failed==="true"){tag.remove();tag=null;}
  return new Promise((resolve,reject)=>{
   const onLoad=()=>window.Tesseract?.createWorker?resolve():reject(new Error("O leitor de texto não inicializou."));
   const onError=()=>reject(new Error("Não foi possível carregar o motor de leitura."));
   if(tag){tag.addEventListener("load",onLoad,{once:true});tag.addEventListener("error",onError,{once:true});return;}
   tag=document.createElement("script");
   tag.src="https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
   tag.async=true;tag.dataset.vl2Ocr="true";tag.onload=onLoad;tag.onerror=onError;
   document.head.appendChild(tag);
  });
 };
 try{await limitWork(load(),12000,"A conexão não conseguiu carregar o leitor de texto.");}
 catch(e){const tag=document.querySelector('script[data-vl2-ocr]');if(tag){tag.dataset.failed="true";tag.remove();}throw e;}
 if(!window.Tesseract?.createWorker)throw new Error("Reconhecimento de texto indisponível.");
}
async function getOCRWorker(){
 if(cachedOCRWorker)return cachedOCRWorker;
 if(!pendingOCRWorker){
  pendingOCRWorker=window.Tesseract.createWorker("por",1).then(w=>{
   cachedOCRWorker=w;return w;
  }).finally(()=>{pendingOCRWorker=null;});
 }
 return limitWork(pendingOCRWorker,25000,"O leitor de texto demorou demais para iniciar.");
}
function discardOCRWorker(worker){
 if(cachedOCRWorker===worker)cachedOCRWorker=null;
 try{worker?.terminate()?.catch?.(()=>{});}catch{}
}
// Detectar o suporte da etiqueta para ampliar o texto sem modificar a foto original.
async function focusLabelCanvas(file,maxSide=3000){
 const bmp=await createImageBitmap(file,{imageOrientation:"from-image"});
 try{
  state.photoAspect=bmp.width/bmp.height;
  const w=Math.max(1,Math.round(bmp.width*320/Math.max(bmp.width,bmp.height))),h=Math.max(1,Math.round(bmp.height*320/Math.max(bmp.width,bmp.height)));
  const thumb=document.createElement("canvas");thumb.width=w;thumb.height=h;
  const g=thumb.getContext("2d",{willReadFrequently:true});g.drawImage(bmp,0,0,w,h);
  const pix=g.getImageData(0,0,w,h).data,N=w*h,choices=[];
  for(const mode of ["color","light"]){
   const mask=new Uint8Array(N),seen=new Uint8Array(N),queue=new Int32Array(N),stride=w+1,sum=new Int32Array(stride*(h+1));
   for(let y=0;y<h;y++){let row=0;for(let x=0;x<w;x++){const i=(y*w+x)*4,r=pix[i],v=pix[i+1],b=pix[i+2];
    const hit=mode==="color"?r>v+15&&v>b+20&&r>130:Math.min(r,v,b)>175&&Math.max(r,v,b)-Math.min(r,v,b)<65;
    row+=hit?1:0;sum[(y+1)*stride+x+1]=sum[y*stride+x+1]+row;}}
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const a=Math.max(0,x-4),b=Math.min(w,x+5),c=Math.max(0,y-4),d=Math.min(h,y+5);
    const total=sum[d*stride+b]-sum[c*stride+b]-sum[d*stride+a]+sum[c*stride+a];
    mask[y*w+x]=total>=(b-a)*(d-c)*.42?1:0;
   }
   for(let i=0;i<N;i++){if(!mask[i]||seen[i])continue;let head=0,tail=1;queue[0]=i;seen[i]=1;
    let x0=w,y0=h,x1=0,y1=0;
    while(head<tail){const k=queue[head++],x=k%w,y=Math.floor(k/w);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
     for(const j of [x?k-1:-1,x<w-1?k+1:-1,y?k-w:-1,y<h-1?k+w:-1])if(j>=0&&mask[j]&&!seen[j]){seen[j]=1;queue[tail++]=j;}
    }
    const bw=x1-x0+1,bh=y1-y0+1,area=bw*bh,ratio=bw/bh,fill=tail/area;
    if(area<N*.055||area>N*.80||ratio<.65||ratio>5.5||fill<.58||bw<w*.25||bh<h*.12)continue;
    if(mode==="light"&&((x0===0&&x1===w-1&&bh>h*.65)||(y0===0&&y1===h-1)))continue;
    choices.push({x0,y0,x1,y1,score:area*fill*(mode==="color"?1.8:1)});
   }
  }
  const c=choices.sort((a,b)=>b.score-a.score)[0];if(!c)return null;
  const px=Math.max(8,(c.x1-c.x0)*.12),py=Math.max(8,(c.y1-c.y0)*.16);
  const x=Math.max(0,Math.floor((c.x0-px)*bmp.width/w)),y=Math.max(0,Math.floor((c.y0-py)*bmp.height/h));
  const right=Math.min(bmp.width,Math.ceil((c.x1+1+px)*bmp.width/w)),bottom=Math.min(bmp.height,Math.ceil((c.y1+1+py)*bmp.height/h));
  const sw=right-x,sh=bottom-y;if(sw*sh>bmp.width*bmp.height*.85)return null;
  const scale=Math.min(4,maxSide/Math.max(sw,sh)),canvas=document.createElement("canvas");
  canvas.width=Math.round(sw*scale);canvas.height=Math.round(sh*scale);
  const ctx=canvas.getContext("2d");ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.drawImage(bmp,x,y,sw,sh,0,0,canvas.width,canvas.height);
  return canvas;
 }finally{bmp.close?.();}
}
function labelTint(canvas){
 try{
  const g=canvas.getContext("2d"),pixels=g.getImageData(0,0,canvas.width,canvas.height).data,counts=new Map();
  const step=Math.max(1,Math.floor(canvas.width*canvas.height/3500));
  for(let i=0;i<pixels.length/4;i+=step){
   const a=i*4,r=pixels[a],v=pixels[a+1],b=pixels[a+2],max=Math.max(r,v,b),min=Math.min(r,v,b);
   if(max<90||max-min<30||max-min>210&&min<15)continue;
   const hue=Math.round((r>=v&&r>=b?(60*(v-b)/(max-min)+360)%360:v>=r&&v>=b?60*(b-r)/(max-min)+120:60*(r-v)/(max-min)+240)/20)*20;
   counts.set(hue,(counts.get(hue)||0)+1);
  }
  const winner=[...counts].sort((a,b)=>b[1]-a[1])[0];
  return winner&&winner[1]>350?String(winner[0]%360):"";
 }catch{return "";}
}
function focusRegion(canvas,x,y,w,h){
 const out=document.createElement("canvas");out.width=Math.max(1,Math.round(canvas.width*w));out.height=Math.max(1,Math.round(canvas.height*h));
 const g=out.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,out.width,out.height);
 g.filter="grayscale(1) contrast(1.2)";g.drawImage(canvas,canvas.width*x,canvas.height*y,canvas.width*w,canvas.height*h,0,0,out.width,out.height);return out;
}
function prepareOCRImage(file,maxSide=2300){
 return createImageBitmap(file,{imageOrientation:"from-image"}).then(bitmap=>{
  try{
   // Etiquetas pequenas precisam de caracteres maiores no OCR; imagens grandes são reduzidas.
   state.photoAspect=bitmap.width/bitmap.height;
    const scale=Math.min(2.3,maxSide/Math.max(bitmap.width,bitmap.height));
   const canvas=document.createElement("canvas");
   canvas.width=Math.max(1,Math.round(bitmap.width*scale));
   canvas.height=Math.max(1,Math.round(bitmap.height*scale));
   const g=canvas.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,canvas.width,canvas.height);
   g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
   g.drawImage(bitmap,0,0,canvas.width,canvas.height);
   return canvas;
  }finally{bitmap.close?.();}
 });
}
async function scanBarcode(file,token=state.sequence){
 let bitmap=null;
 const codes=[];
 const put=(raw,format,region=null)=>{
  const value=str(raw).trim().slice(0,800),label=str(format).toLowerCase();
  if(!value||codes.some(x=>x.value===value&&x.format===label))return;
  const digitsRead=digits(value),number=/upc.a/.test(label)&&digitsRead.length===12?"0"+digitsRead:digitsRead;
  const ean=(/ean.13|upc.a/.test(label)||label==="zxing"&&catalog.some(x=>x.barcode===number))&&eanValid(number)?number:"";
  codes.push({value,format:label||"desconhecido",ean});
  if(ean&&region&&token===state.sequence&&!state.barcodeRegion)
   state.barcodeRegion={x:region.x,y:region.y,w:region.width,h:region.height,iw:region.iw,ih:region.ih};
 };
 try{
  bitmap=await createImageBitmap(file,{imageOrientation:"from-image"});
  const scale=Math.min(1,2600/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);
  if(typeof BarcodeDetector!=="undefined")try{
   const formats=["ean_13","ean_8","upc_a","code_128","qr_code","data_matrix","pdf417"];
   const available=typeof BarcodeDetector.getSupportedFormats==="function"
    ?await limitWork(BarcodeDetector.getSupportedFormats(),1500,"Formatos não consultados"):formats;
   const enabled=formats.filter(x=>available.includes(x));
   if(enabled.length)for(const code of await limitWork(new BarcodeDetector({formats:enabled}).detect(canvas),4300,"Leitor nativo indisponível")){
    const b=code.boundingBox;
    put(code.rawValue,code.format,b?.width?{x:b.x,y:b.y,width:b.width,height:b.height,iw:canvas.width,ih:canvas.height}:null);
   }
  }catch{}
  if(!codes.some(x=>x.ean)&&!codes.some(x=>/qr|data.matrix/.test(x.format)))try{
   const mod=await limitWork(import("https://cdn.jsdelivr.net/npm/@zxing/browser@0.2.1/+esm"),3600,"ZXing indisponível");
   const reader=new mod.BrowserMultiFormatReader();
   for(const sample of [canvas,rotateBitmapCanvas(canvas,90,2300)]){
    try{
     const result=await limitWork(reader.decodeFromCanvas(sample),2500,"Código não encontrado");
     put(str(result?.getText?.()||result?.text||""),str(result?.getBarcodeFormat?.()??"zxing"));
    }catch{}
   }
  }catch{}
 }catch{}finally{bitmap?.close?.();}
 if(token===state.sequence)state.codeEvidence=codes;
 const valid=distinct(codes.map(x=>x.ean));
 return valid.length===1?valid[0]:"";
}
async function printedEANNearBarcode(file,worker){
 const r=state.barcodeRegion;if(!r?.w||!r.ih)return "";
 let bmp=null;
 try{
  bmp=await createImageBitmap(file,{imageOrientation:"from-image"});
  const mx=bmp.width/r.iw,my=bmp.height/r.ih;
  const left=Math.max(0,Math.round((r.x-r.w*.26)*mx));
  const top=Math.max(0,Math.round((r.y-r.h*.38)*my));
  const right=Math.min(bmp.width,Math.round((r.x+r.w*1.26)*mx));
  const bottom=Math.min(bmp.height,Math.round((r.y+r.h*2.2)*my));
  if(right<=left||bottom<=top)return "";
  const width=right-left,height=bottom-top,scale=Math.min(3.5,1600/width);
  const canvas=document.createElement("canvas");
  canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
  const g=canvas.getContext("2d");g.fillStyle="white";g.fillRect(0,0,canvas.width,canvas.height);
  g.filter="grayscale(1) contrast(1.55)";g.drawImage(bmp,left,top,width,height,0,0,canvas.width,canvas.height);
  // Isolar a linha de algarismos da imagem original, sem usar o EAN decodificado como texto.
  const line=document.createElement("canvas");line.width=canvas.width;line.height=Math.max(1,Math.round(canvas.height*.53));
  line.getContext("2d").drawImage(canvas,0,canvas.height-line.height,line.width,line.height,0,0,line.width,line.height);
  try{
   await worker.setParameters({tessedit_pageseg_mode:"7",tessedit_char_whitelist:"0123456789 "});
   const read=await limitWork(worker.recognize(line),8000,"Leitura de dígitos interrompida");
   const num=getEAN(read.data?.text||"");if(num)return num;
  }catch{}finally{await worker.setParameters({tessedit_pageseg_mode:"6",tessedit_char_whitelist:""});}
  const data=await limitWork(worker.recognize(canvas),7200,"A leitura dos números foi interrompida");return getEAN(data.data?.text||"");
 }catch{return "";}finally{bmp?.close?.();}
}
function rotateBitmapCanvas(source,angle,maxDim=3000){
 const sw=source.width,sh=source.height,scale=Math.min(1,maxDim/Math.max(sw,sh));
 const cw=Math.max(1,Math.round(sw*scale)),ch=Math.max(1,Math.round(sh*scale));
 const out=document.createElement("canvas");
 out.width=Math.abs(angle)%180===90?ch:cw;out.height=Math.abs(angle)%180===90?cw:ch;
 const g=out.getContext("2d");g.translate(out.width/2,out.height/2);g.rotate(angle*Math.PI/180);
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
 g.drawImage(source,-cw/2,-ch/2,cw,ch);
 return out;
}
async function enhanceForOCR(file){
 let bitmap=null;
 try{
  bitmap=await createImageBitmap(file);
  const width=Math.min(2800,Math.max(1500,bitmap.width));
  const height=Math.round(bitmap.height*width/bitmap.width);
  if(height>3800)throw Error("Imagem excessivamente alta");
  const canvas=document.createElement("canvas");
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  ctx.fillStyle="#fff";ctx.fillRect(0,0,width,height);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  ctx.filter="contrast(1.4) brightness(1.11) saturate(0)";
  ctx.drawImage(bitmap,0,0,width,height);
  return canvas;
 }catch{return null;}finally{bitmap?.close?.();}
}

async function prepareOCRBand(file,from,to,contrast=false){
 let bmp=null;
 try{
  bmp=await createImageBitmap(file,{imageOrientation:"from-image"});
  const top=Math.floor(bmp.height*from),height=Math.max(1,Math.floor(bmp.height*to)-top);
  const scale=Math.min(2,2700/bmp.width,3500/height);
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(bmp.width*scale));
  canvas.height=Math.max(1,Math.round(height*scale));
  const ctx=canvas.getContext("2d");
  ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  if(contrast)ctx.filter="grayscale(1) contrast(1.45) brightness(1.05)";
  ctx.drawImage(bmp,0,top,bmp.width,height,0,0,canvas.width,canvas.height);
  return canvas;
 }finally{bmp?.close?.();}
}
// Isola duas etiquetas em uma foto sem misturar CNPJ/endereço da caixa com EAN da cumbuca.
// Uma divisão de quadro é apenas uma tentativa: se não reconhecer dois rótulos,
// permanece pendente e oferece recorte opcional, jamais inventa dados.
async function prepareOCRHalf(file,side){
 const bitmap=await createImageBitmap(file,{imageOrientation:"from-image"});
 try{
  const vertical=bitmap.width<=bitmap.height*1.05;
  const width=vertical?bitmap.width:Math.ceil(bitmap.width*.53);
  const height=vertical?Math.ceil(bitmap.height*.53):bitmap.height;
  const x=vertical?0:(side===0?0:bitmap.width-width);
  const y=vertical?(side===0?0:bitmap.height-height):0;
  const zoom=Math.min(2.5,2500/width,3000/height);
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(width*zoom));
  canvas.height=Math.max(1,Math.round(height*zoom));
  const ctx=canvas.getContext("2d");
  ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  ctx.drawImage(bitmap,x,y,width,height,0,0,canvas.width,canvas.height);
  return canvas;
 }finally{bitmap.close?.();}
}
function interpretPairedText(a,b,barcode=""){
 const scanned=[a,b].map(text=>{
  const normalized=norm(text);
  return {text,box:/\b(?:PRODUZIDO\s+POR|COMERCIALIZADO\s+POR|CNPJ|MEI\s*[-]?\s*(?:PA|V|P)(?:50|80))\b/.test(normalized),
   unit:/\b(?:EMB(?:ALADO|ALAGEM)?\s*[:\-]?\s*\d|CUMBUCA|EAN)\b/.test(normalized)||!!getEAN(text)};
 });
 const boxIndex=scanned.findIndex(x=>x.box);
 const unitIndex=scanned.findIndex((x,i)=>i!==boxIndex&&x.unit&&!x.box);
 if(boxIndex===-1||unitIndex===-1)return null;
 const box=extract(scanned[boxIndex].text,""),unit=extract(scanned[unitIndex].text,barcode);
 return {detected:true,orientation:boxIndex===0?"caixa à esquerda/acima":"caixa à direita/abaixo",
  boxText:scanned[boxIndex].text,unitText:scanned[unitIndex].text,
  box:{trace:box.fields.rastreio||"",variety:box.identity.variety||"",model:box.boxModel?.code||"",
   klass:box.identity.klass||"",producer:box.fields.produtor||"",merchant:box.fields.comercializado||""},
  unit:{trace:unit.fields.rastreio||"",variety:unit.identity.variety||"",
   ean:barcode||unit.fields.barcode||"",date:unit.printedDate||""}};
}
function ocrTraceCandidates(raw){
 const re=/\bR[\s\-–—]*(\d{2})[\s\-–—]*([0-9A-Za-z_./]{2,40})[\s\-–—]*(\d{4})[\s\-–—]*([C58])[\s\-–—]*([A-Za-z0-9]{2,5})\b/gi;
 return distinct([...str(raw).matchAll(re)].map(m=>"R-"+m[1]+"-"+m[2].toUpperCase()+"-"+m[3]+"-"+m[4].toUpperCase()+"-"+m[5].toUpperCase()));
}
function ocrConflictKeys(passages){
 const values={rastreio:ocrTraceCandidates(passages.join("\n")),data:distinct(passages.map(p=>extract(p,"").printedDate).filter(Boolean)),classificacao:distinct(passages.map(p=>extract(p,"").identity.klass).filter(Boolean))};
 for(const key of ["cnpj","cnpjComercial","ggn","ggnComercial","gln","glnComercial"]){
  values[key]=distinct(passages.filter(Boolean).map(p=>extract(p,"").fields[key]).filter(Boolean));
 }
 return Object.entries(values).filter(([key,list])=>list.length>1).map(([key])=>key);
}
function supplementExtractedFields(data,passages,barcode){
 const fields=["rastreio","cnpj","cnpjComercial","ggn","ggnComercial","gln","glnComercial","lote","ieProdutor","ieComercial","emailProdutor","emailComercial","siteProdutor","siteComercial","cepProdutor","cepComercial","produtor","comercializado","enderecoProdutor","enderecoComercial","geoProdutor","geoComercial"];
 const candidates=passages.map(text=>extract(text,barcode).fields);
 for(const key of fields){
  const readings=distinct(candidates.map(x=>x[key]).filter(Boolean));
  if(!data.fields[key]&&readings.length===1){
   data.fields[key]=readings[0];
   data.sources[key]="Leitura ampliada da fotografia";
  }
 }
 const readings=passages.map(x=>extract(x,barcode));
 const klass=distinct(readings.map(x=>x.identity.klass));if(!data.identity.klass&&klass.length===1)data.identity.klass=klass[0];
 const printed=distinct(readings.map(x=>x.printedDate).filter(Boolean));
 if(!data.printedDate&&printed.length===1){
  data.printedDate=printed[0];data.fields.data=printed[0];data.sources.data="Leitura ampliada da fotografia";
 }
 return data;
}
function mergeOCRPassages(passages){
 const seen=new Set(),out=[];
 const ranked=passages.filter(Boolean).slice().sort((a,b)=>ocrEvidenceScore(b)-ocrEvidenceScore(a));
 for(const passage of ranked)for(const raw of passage.split(/\r?\n/)){
  const line=raw.trim(),key=norm(line).replace(/\s+/g,"");
  if(!line||key.length<2||seen.has(key))continue;
  seen.add(key);out.push(line);
 }
 return out.join("\n").slice(0,16000);
}
function shouldScanOCRBands(raw,deep=false){
 if(deep)return true;
 const text=norm(raw);if(text.length<18)return true;
 const scanned=extract(raw,""),f=scanned.fields;
 const sig=varieties.find(v=>v[2]===scanned.track?.variety)?.[0];
 if(sig&&scanned.printedNameVariety&&sig!==scanned.printedNameVariety)return true;
 if(!f.rastreio||(!scanned.identity.variety&&!f.produto))return true;
 if(/\bCNPJ\b/.test(text)&&!f.cnpj&&!f.cnpjComercial)return true;
 if(/\bGGN\b/.test(text)&&!f.ggn&&!f.ggnComercial)return true;
 if(/\bGLN\b/.test(text)&&!f.gln&&!f.glnComercial)return true;
 if(/LOCALIZACAO\s+GEOGRAFICA/.test(text)&&!/[NS][\s\d°'".]*[EWO]/.test(text))return true;
 if(/\b(?:CLASSE|CLASSIFICACAO)\b/.test(text)&&!scanned.identity.klass)return true;
 if(state.documental&&["caixa","sacola","exportacao"].includes(scanned.identity.kind)&&(!scanned.identity.klass||!f.produtor||!f.comercializado))return true;
 return false;
}
function ocrEvidenceScore(value){
 const text=norm(value);let score=Math.min(200,text.length)/20;
 if(/\bR-\d{2}-[A-Z0-9./_]+-\d{4}-[C58]-[A-Z0-9]{2,5}\b/.test(text))score+=30;
 if(/\bCNPJ\b/.test(text))score+=7;
 if(/\b(?:PRODUZIDO\s+POR|COMERCIALIZADO\s+POR)\b/.test(text))score+=9;
 if(/\bGLN\b/.test(text))score+=7;
 if(/LOCALIZACAO\s+GEOGRAFICA/.test(text))score+=9;
 if(/\bCEP\b/.test(text))score+=4;
 if(/\bGGN\b/.test(text))score+=7;
 if(/\b(?:EMBALADO|EMBALAGEM|DATA)\b/.test(text))score+=4;
 if(varieties.some(v=>v[3].some(a=>text.includes(norm(a)))))score+=12;
 if(getEAN(text))score+=20;
 return score;
}
async function readPhoto(deep=false){
 if(!state.photo||!ctx?.canAccess?.())return;
 const seq=++state.sequence,photo=state.photo,progress=el("vl2-progress");
 const existingPasses=deep?(state.ocrRawPassages||[]).slice():[];
 const existingBarcode=deep?state.barcodeBars:"";
 const existingPrinted=deep?state.barcodePrinted:"";
 state.barcodeRegion=null;state.analysisError="";state.scanCompleted=false;state.reviewRequested=false;state.reviewed=false;state.traceVisualCheck="";state.classVisual=false;
 state.ocrConflicts=[];state.ocrPasses=0;state.pairedEvidence=null;state.aiUsed=false;state.aiText="";state.aiError="";showResult();
 if(progress){progress.hidden=false;progress.textContent="Preparando a fotografia original…";}
 let worker=null,recognized=mergeOCRPassages(existingPasses),barcode=existingBarcode||"",printedNumber=existingPrinted||"",failure="",printedConflict=false;
 const passages=existingPasses;
 const update=message=>{if(seq===state.sequence&&progress)progress.textContent=message;};
 const readPass=async(canvas,ms,psm="3")=>{
  if(!worker||seq!==state.sequence)return "";
  if(worker.setParameters)await limitWork(worker.setParameters({tessedit_pageseg_mode:psm}),3000,"Configuração de leitura interrompida.");
  return str((await limitWork(worker.recognize(canvas),ms,"Tempo de leitura excedido.")).data?.text||"").trim();
 };
 const run=async()=>{
  try{
   update("Inicializando o leitor de texto…");
   await ensureOCR();worker=await getOCRWorker();if(seq!==state.sequence)return;
   if(!passages.length||deep){
    update(deep?"Lendo novamente a fotografia com resolução ampliada…":"Lendo todas as informações da etiqueta…");
    const focus=await limitWork(focusLabelCanvas(photo,deep?4200:3600),4000,"Localização automática interrompida.").catch(()=>null);
     const canvas=focus||await limitWork(prepareOCRImage(photo,deep?4200:3200),deep?6500:3500,"Falha ao preparar foto.");
     state.labelTint=labelTint(canvas);
    try{
      const original=await readPass(canvas,16000,"3");if(original)passages.push(original);
      if(focus&&seq===state.sequence&&(deep||shouldScanOCRBands(original))){
       const first=norm(original);
       if(deep&&/COMERCIALIZADO|PRODUZIDO|CNPJ|CLASSE\s*:|MEI\s*[-]?\s*PA/.test(first)&&focus.width>focus.height*1.15){
        for(const x of [0,.49]){
         if(seq!==state.sequence)break;
         const col=await readPass(focusRegion(focus,x,0,.51,1),11000,"6");
         if(col&&/COMERCIALIZADO|PRODUZIDO|CNPJ/.test(norm(col)))passages.push(col);
        }
       }else if(deep){
        const top=await readPass(focusRegion(focus,0,0,1,.72),10000,"6");
        if(top)passages.push(top);
        if(!ocrTraceCandidates(passages.join("\n")).length){const mid=await readPass(focusRegion(focus,0,.20,1,.47),10000,"6");if(mid)passages.push(mid);}
        if(!getEAN(passages.join("\n"))){const bottom=await readPass(focusRegion(focus,0,.62,1,.38),9000,"6");if(bottom)passages.push(bottom);}
       }
       // Preservar a foto inteira como evidência: o recorte é uma tentativa, não uma validação.
       if(!original||deep||state.pairRequested){
        const fallback=await limitWork(prepareOCRImage(photo,deep?4200:3200),4500,"Falha ao preparar imagem completa.");
        const full=await readPass(fallback,12000,"3");if(full)passages.push(full);
       }
      }
     }
    catch(e){failure=e?.message||"A leitura inicial não foi concluída.";discardOCRWorker(worker);worker=null;}
   }
   if(seq!==state.sequence)return;
   if(!worker){
    try{update("Reiniciando o reconhecimento para uma nova tentativa…");await ensureOCR();worker=await getOCRWorker();}
    catch(e){failure=e?.message||failure;}
   }
   if(worker&&shouldScanOCRBands(passages.join("\n"),deep)){
    const needTrace=!ocrTraceCandidates(passages.join("\n")).length;
    const regions=deep?
      [{a:0,b:.42,contrast:false,name:"superior"},{a:.30,b:.75,contrast:true,name:"central"},{a:.62,b:1,contrast:true,name:"inferior"}]:
      needTrace?[{a:.25,b:1,contrast:true,name:"da rastreabilidade"}]:
      [{a:0,b:.85,contrast:true,name:"da classe e dos dados cadastrais"}];
    const bands=regions;
    for(const band of bands){
     if(seq!==state.sequence||!worker)break;
     update("Ampliando e verificando a região "+band.name+"…");
     try{
      const canvas=await limitWork(prepareOCRBand(photo,band.a,band.b,band.contrast),3500,"Falha ao ampliar a região.");
      const recognizedBand=await readPass(canvas,10500,"6");
      if(recognizedBand)passages.push(recognizedBand);
     }catch(e){
      if(!passages.length)failure=failure||"A leitura da região não foi concluída.";
      discardOCRWorker(worker);worker=null;break;
     }
    }
   }
   if(seq!==state.sequence)return;
   recognized=mergeOCRPassages(passages);
   if(worker&&deep&&(!ocrTraceCandidates(recognized).length||passages.length<2)){
    update("Realçando pequenos caracteres e a linha de rastreabilidade…");
    const improved=await limitWork(enhanceForOCR(photo),3500,"Falha no contraste.").catch(()=>null);
    if(improved){
     try{const enhanced=await readPass(improved,7500);if(enhanced)passages.push(enhanced);recognized=mergeOCRPassages(passages);}
     catch{failure=failure||"Leitura complementar incompleta.";discardOCRWorker(worker);worker=null;}
    }
   }
  }catch(e){failure=e?.message||"Reconhecimento não concluído.";}
  if(seq!==state.sequence)return;
  // Modelo visual complementar: nunca substitui a decodificação independente das barras.
  // A presença de dados institucionais não indica duas etiquetas. A IA também examina caixas.
  if(localAIEnabled&&globalThis.navigator?.gpu&&!state.pairRequested&&seq===state.sequence&&(deep||!recognized||localAIWorker&&(shouldScanOCRBands(recognized)||ocrConflictKeys(passages).length))){
   try{
    update("Preparando IA visual local (primeiro uso pode baixar o modelo)…");
    const focus=await limitWork(focusLabelCanvas(photo,1800),4000,"Recorte indisponível").catch(()=>null);
    const input=focus?await new Promise(resolve=>focus.toBlob(b=>resolve(b||photo),"image/jpeg",.98)):photo;
    const visual=await localVisualRead(input,update,deep);
    if(seq!==state.sequence)return;
    if(visual.length){state.aiUsed=true;state.aiText=visual.join("\n");passages.push(...visual);recognized=mergeOCRPassages(passages);}
   }catch(e){if(seq===state.sequence)state.aiError=String(e.message||"IA local indisponível.");}
  }
  if(seq!==state.sequence)return;
  state.ocrConflicts=ocrConflictKeys(passages);state.ocrPasses=passages.length;state.ocrRawPassages=passages.slice();
  const printedCandidates=distinct(passages.map(getEAN).filter(Boolean));
  printedConflict=printedCandidates.length>1;
  const likelyBox=/\b(?:PRODUZIDO\s+POR|COMERCIALIZADO\s+POR|CNPJ|GGN|GLN|LOCALIZACAO\s+GEOGRAFICA|CLASSE\s*:|PESO\s*:\s*[58][,.]?\d*\s*KG)\b/.test(norm(recognized));
  if(!likelyBox||state.pairRequested||getEAN(recognized)||/\b(?:EAN|QR|CODIGO DE BARRAS)\b/.test(norm(recognized))||ocrTraceCandidates(recognized).length>1){update("Lendo códigos de barras e QR Code…");barcode=barcode||await limitWork(scanBarcode(photo,seq),9200,"Leitura dos códigos interrompida.").catch(()=>"");}
  if(seq!==state.sequence)return;
  printedNumber=printedNumber||getEAN(recognized);
  if(barcode&&worker&&!printedNumber){
   update("Lendo separadamente os números impressos sob as barras…");
   printedNumber=await printedEANNearBarcode(photo,worker);
  }
  const boxText=/\b(?:PRODUZIDO\s+POR|COMERCIALIZADO\s+POR|CNPJ|GGN|GLN|MEI\s*[-]?\s*(?:PA|V|P)(?:50|80))\b/.test(norm(recognized));
  const pairSuspected=boxText&&ocrTraceCandidates(recognized).length>1;
  if(worker&&(pairSuspected||state.pairRequested)&&state.photoAspect>.45){
   update("Conferindo caixa e cumbuca separadamente na mesma fotografia…");
   try{
    const halves=[];
    for(const half of [0,1]){
     const canvas=await limitWork(prepareOCRHalf(photo,half),3600,"Falha ao ampliar uma das etiquetas.");
     halves.push(await readPass(canvas,7800));
    }
    const pair=interpretPairedText(halves[0],halves[1],barcode);
    if(pair){
     state.pairedEvidence=pair;
     recognized=pair.boxText;
     passages.splice(0,passages.length,pair.boxText);
     state.ocrConflicts=ocrConflictKeys(passages);
     state.ocrPasses+=2;
     state.ocrRawPassages=passages.slice();
     printedNumber=printedNumber||getEAN(pair.unitText);
    }else if(state.pairRequested){
     state.pairedEvidence={detected:false,reason:"As duas regiões não foram identificadas como caixa e cumbuca."};
    }
   }catch(err){
    if(state.pairRequested)state.pairedEvidence={detected:false,reason:err?.message||"Fotografia insuficiente."};
   }
  }
 };
 try{await limitWork(run(),deep||state.pairRequested?240000:localAIEnabled?115000:65000,"Limite de leitura atingido. A foto foi preservada.");}
 catch(e){failure=e?.message||"Leitura interrompida.";if(worker)discardOCRWorker(worker);}
 finally{
  if(seq===state.sequence&&ctx?.canAccess?.()){
   try{
    if(!state.pairedEvidence?.detected&&passages.length){recognized=mergeOCRPassages(passages);state.ocrRawPassages=passages.slice();state.ocrConflicts=ocrConflictKeys(passages);state.ocrPasses=passages.length;}
    const codeForLabel=state.pairedEvidence?.detected?"":barcode;
    const data=supplementExtractedFields(extract(recognized,codeForLabel),passages,codeForLabel);
    if([data.fields.ggn,data.fields.ggnComercial,data.fields.gln,data.fields.glnComercial].includes(data.fields.barcode)||((state.entities||[]).some(x=>[x.ggn,x.gln].includes(data.fields.barcode))&&!catalog.some(x=>x.barcode===data.fields.barcode))){data.fields.barcode="";data.sources.barcode="";}
    state.text=recognized;state.barcode=barcode||data.fields.barcode;
    state.barcodeBars=barcode;state.barcodePrinted=printedConflict?"":printedNumber||getEAN(recognized);
    state.detected=data;state.fields=data.fields;state.sources=data.sources;state.matches=data.matches;
    if(!state.clientConfirmed||state.clientFromCatalog){
     state.identity.client=data.detectedClient;state.clientFromCatalog=false;state.clientConfirmed=false;
     const eligible=distinct((data.codeClients||[]).map(catalogClient));
     const printedClients=distinct((data.wordClients||[]).map(catalogClient));
     if(barcode&&eanValid(barcode)&&eligible.length===1&&eligible[0]!=="cia"&&catalogClient(data.detectedClient)===eligible[0]&&printedClients.every(x=>x===eligible[0])&&!state.pairedEvidence?.detected){
      state.identity.client=eligible[0];state.clientConfirmed=true;state.clientFromCatalog=true;
     }
    }
    state.identity.kind=data.identity.kind;state.identity.variety=data.identity.variety;state.identity.klass=data.identity.klass;
    state.analysisError=failure||(!recognized?"Não foi possível reconhecer texto nesta fotografia com segurança.":"");
    state.ocrFailed=!!state.analysisError;state.scanCompleted=true;state.issues=[];
    showResult();
    if(el("vl2-results")&&window.innerWidth<1000)el("vl2-results").scrollIntoView({behavior:"smooth",block:"start"});
    notice(state.analysisError?"Leitura parcial. Confira os campos pendentes.":state.aiUsed?"Leitura visual local concluída.":state.aiError?"IA local indisponível; leitura convencional utilizada.":"Leitura concluída.",!!state.analysisError);
   }catch(e){state.analysisError=e?.message||"Erro ao interpretar a etiqueta.";state.scanCompleted=false;showResult();notice(state.analysisError,true);}
  }
  if(progress)progress.hidden=true;
 }
}

function clientChooser(){
 const active=state.identity.client;
 const candidates=distinct((state.detected?.codeClients||[]).map(catalogClient));
 const quick=!state.clientConfirmed&&candidates.length?'<div class="vl2-trace-review-actions">'+candidates.map(id=>'<button type="button" data-vl2-client="'+esc(id)+'" data-label="'+esc(norm(nameOf(clients,id)))+'">'+esc(nameOf(clients,id))+'</button>').join("")+'</div><small>'+esc(candidates.length>1?"EAN compartilhado: confirme apenas o cliente real.":"Cliente identificado pelo catálogo: confirme a ordem.")+'</small>':"";
 return '<div class="vl2-client-wrap"><div class="vl2-control-label">Cliente</div>'+quick+
  '<details name="vl2-choice" class="vl2-client-combo" id="vl2-client-combo"><summary><span class="vl2-search-icon" aria-hidden="true">⌕</span><strong>'+esc(active?nameOf(clients,active):"Pesquisar ou selecionar cliente")+'</strong><em>'+esc(state.clientConfirmed?"Alterar":"Confirmar")+'</em></summary>'+
  '<div class="vl2-client-pop"><div class="vl2-popup-header"><strong>Selecionar cliente</strong><button type="button" data-vl2-close-lookup aria-label="Fechar seleção">✕</button></div><input id="vl2-client-search" type="search" autocomplete="off" aria-label="Pesquisar cliente" placeholder="Digite o nome do cliente…"><div class="vl2-client-options">'+
  sortedClients.map(c=>'<button type="button" data-vl2-client="'+esc(c[0])+'" data-label="'+esc(norm(c[1]))+'">'+esc(c[1])+'</button>').join("")+
  '</div></div></details>'+'<p class="vl2-help">'+(state.clientFromCatalog?"Cliente único no catálogo; confirme com a ordem ao salvar.":state.clientConfirmed?"Cliente confirmado.":active?"Confirme o cliente sugerido.":"Selecione o cliente.")+'</p></div>';
}
function lookupPicker(items,key,value,placeholder,attribute){
 const ordered=items.slice().sort((a,b)=>a[1].localeCompare(b[1],"pt-BR",{numeric:true,sensitivity:"base"}));
 const selected=ordered.find(x=>x[0]===value),attr=attribute==="trace"?"data-vl2-option-trace":"data-vl2-option-identity";
 const list=ordered.map(x=>'<button type="button" '+attr+'="'+esc(key)+'" data-pick-value="'+esc(x[0])+'" data-pick-label="'+esc(norm(x[1]))+'"'+(x[0]===value?' aria-current="true"':'')+'>'+esc(x[1])+'</button>').join("");
 return '<details name="vl2-choice" class="vl2-lookup"><summary><span class="vl2-search-icon" aria-hidden="true">⌕</span><span>'+esc(selected?selected[1]:placeholder)+'</span><b aria-hidden="true">⌄</b></summary><div class="vl2-lookup-pop"><div class="vl2-popup-header"><strong>'+esc(placeholder)+'</strong><button type="button" data-vl2-close-lookup aria-label="Fechar opções">✕</button></div><input type="search" data-vl2-search-choice autocomplete="off" placeholder="Pesquisar opção…" aria-label="Pesquisar '+esc(placeholder)+'"><div class="vl2-lookup-list">'+list+'</div></div></details>';
}
function traceOptions(items,key,placeholder){return lookupPicker(items,key,state.expected[key],placeholder,"trace");}
function traceBuilder(){
 const year=Number(new Date().getFullYear());
 const years=Array.from({length:11},(_,i)=>{const y=String(year-5+i).slice(-2);return [y,String(year-5+i)];});
 const day=Array.from({length:31},(_,i)=>[String(i+1).padStart(2,"0"),String(i+1).padStart(2,"0")]);
 const month=Array.from({length:12},(_,i)=>[String(i+1).padStart(2,"0"),String(i+1).padStart(2,"0")]);
 const letters=["A","B","C","D","1","2","3","4"].map(x=>[x,x]);
 const varietiesCodes=varieties.filter(x=>x[2]).slice().sort((a,b)=>a[1].localeCompare(b[1],"pt-BR")).map(x=>[x[2],x[2]+" · "+x[1]]);
 const siteAreas=(()=>{try{return typeof A==="object"&&A?Object.keys(A).map(digits).filter(x=>x.length>=3&&x.length<=5):[];}catch{return [];}})();
 const expected=expectedCode(),observed=state.fields.rastreio||"",box=category()==="box",autoMethod=!state.expected.method&&box?modelMethod():"";
 const same=expected&&observed&&codeMatchesReference(expected,observed);
 const status=expected?(observed?(same?"Códigos coincidem":"Rastreabilidade divergente"):"Código digitado; foto não legível"):"Informe os campos da produção";
 const traceOk=Boolean(observed&&parseTrace(observed)&&!state.ocrConflicts.includes("rastreio"));
 return '<section class="vl2-trace" aria-label="Conferência da rastreabilidade"><div class="vl2-trace-title"><strong>Rastreabilidade</strong><span>Confira a leitura</span></div>'+
  '<div class="vl2-trace-found"><small>Reconhecida na fotografia</small><strong>'+esc(observed||"Não identificada")+'</strong></div>'+
  '<details class="vl2-trace-review"'+(state.traceVisualCheck==="no"?" open":"")+'><summary>Corrigir ou conferir leitura da foto</summary>'+
  '<div class="vl2-trace-review-actions"><button type="button" data-vl2-trace-check="yes" class="'+(state.traceVisualCheck==="yes"?"is-confirmed":"")+'" '+(!traceOk?'disabled title="Leitura incompleta ou conflitante"':'')+'>✓ Sim, confere</button>'+
  '<button type="button" data-vl2-trace-check="no" class="'+(state.traceVisualCheck==="no"?"is-correction":"")+'">Não, corrigir</button></div>'+
  (state.traceVisualCheck==="yes"?'<div class="vl2-trace-accepted">✓ Leitura confirmada visualmente · '+esc(observed)+'</div>':"")+
  (state.traceVisualCheck==="no"?'<label class="vl2-trace-correct">Código correto que aparece na etiqueta<input data-vl2-field="rastreio" type="text" spellcheck="false" autocomplete="off" autocapitalize="characters" maxlength="70" value="'+esc(observed||"")+'" placeholder="R-26-0106B-2110-C-VI"></label>':"")+
  '<small>Confirmação visual não substitui a ordem de produção.</small></details>'+
  '<details class="vl2-trace-order"'+(!expected?" open":"")+'><summary>Comparar com a ordem de produção</summary>'+
  '<p>Preencha apenas quando for verificar a rastreabilidade contra a referência independente da produção.</p>'+
  '<label class="vl2-quick-trace">Rastreabilidade da ordem<input data-vl2-trace="raw" type="text" inputmode="text" spellcheck="false" autocomplete="off" autocapitalize="characters" maxlength="70" value="'+esc(state.expected.raw||"")+'" placeholder="R-26-0106B-2110-C-VI"></label>'+
  '<details class="vl2-trace-manual"><summary>Não tem o código completo? Montar por partes</summary>'+
  '<div class="vl2-trace-grid">'+
  '<label>Prefixo<input readonly value="R" aria-label="Prefixo R"></label>'+
  '<div class="vl2-trace-field"><span>Ano</span>'+traceOptions(years,"year","Ano")+'</div>'+
  '<label class="vl2-trace-area">Área<input data-vl2-trace="area" maxlength="20" list="vl2-areas" value="'+esc(state.expected.area)+'" placeholder="Código do produtor"><datalist id="vl2-areas">'+distinct([...siteAreas,state.detected?.track?.area,...(state.history||[]).map(x=>parseTrace(x?.fields?.rastreio||"")?.area)]).filter(Boolean).map(x=>'<option value="'+esc(x)+'"></option>').join("")+'</datalist></label>'+
  '<label>Válvula'+'<input data-vl2-trace="valve" maxlength="16" list="vl2-valves" value="'+esc(state.expected.valve)+'" placeholder="Letra ou número"><datalist id="vl2-valves">'+letters.map(x=>'<option value="'+x[0]+'"></option>').join("")+'</datalist>'+'</label>'+
  '<div class="vl2-trace-field"><span>Dia</span>'+traceOptions(day,"day","Dia")+'</div>'+
  '<div class="vl2-trace-field"><span>Mês</span>'+traceOptions(month,"month","Mês")+'</div>'+
  (box?(autoMethod?'<div class="vl2-trace-field vl2-trace-inferred"><span>Pesagem identificada</span><strong>'+(autoMethod==="5"?"5 kg":"8 kg")+' · dois códigos da etiqueta conferem</strong></div>':'<div class="vl2-trace-field"><span>Identificação da caixa / pesagem</span>'+traceOptions([["C","C · Contentor"],["5","5 · Caixa 5 kg"],["8","8 · Caixa 8 kg"]],"method","Código da caixa")+'</div>'):"")+
  '<div class="vl2-trace-field"><span>Variedade</span>'+traceOptions(varietiesCodes,"variety","Sigla")+'</div></div></details>'+
  '<div class="vl2-trace-compare"><div><small>Na fotografia</small><strong>'+esc(observed||"Não identificado")+'</strong></div><div><small>Referência informada</small><strong>'+esc(expected?(box?expected:expected.replace("-*-","-(impresso)-")):"Preenchimento incompleto")+'</strong></div></div>'+
  '<div class="vl2-reference-hint">Confira os valores corretos da ordem de produção antes da comparação.</div></details></section>';
}
function fact(label,value,source){
 return '<div class="vl2-fact"><small>'+esc(label)+'</small><strong>'+esc(value||"Não identificado")+'</strong>'+(source?'<span>'+esc(source)+'</span>':"")+'</div>';
}
function category(){
 const k=state.identity.kind;
 return ["caixa","sacola","exportacao"].includes(k)?"box":["cumbuca","cumbuca500","cumbuca250","cinta500","cinta250"].includes(k)?"unit":"other";
}
function detailsView(){
 const k=state.identity.kind,v=state.identity.variety,f=state.fields,src=state.sources;
 if(!state.photo)return '<div class="vl2-start"><strong>Fotografe uma etiqueta ou as duas juntas</strong><p>O VITRA identifica o modelo, lê os dados impressos e cruza o que foi reconhecido com o manual e os padrões cadastrados.</p></div>';
 let facts=fact("Tipo de etiqueta",nameOf(kinds,k),k?"Reconhecido · alterável em ajustes":"Não foi possível identificar com segurança")+
  fact("Variedade",nameOf(varieties,v),v?"Rastreabilidade / texto / catálogo":"A confirmar")+
  fact("Classificação",state.identity.klass,"Identificada quando disponível");
 if(category()==="box"){
  facts+=fact("Peso da caixa",f.peso,src.peso)+fact("Lote",f.lote,src.lote)+
    fact("Produtor",state.referenceProducer?.name||f.produtor,state.referenceProducer?"Identificação na base privada":"Foto / referência")+
    fact("Endereço cadastrado · produtor",state.referenceProducer?.address||"","Referência; não substitui a foto")+
    fact("CNPJ do produtor",f.cnpj,src.cnpj)+fact("GGN",f.ggn,src.ggn)+
    fact("Comercializado por",state.referenceMerchant?.name||f.comercializado,src.comercializado)+
    fact("Endereço cadastrado · comercialização",state.referenceMerchant?.address||"","Referência; não substitui a foto")+
    fact("CNPJ comercial",f.cnpjComercial,src.cnpjComercial)+
    fact("CEP do produtor",f.cepProdutor,"Foto")+fact("CEP comercial",f.cepComercial,"Foto")+
    fact("Inscrição estadual do produtor",f.ieProdutor,"Foto")+fact("Inscrição estadual comercial",f.ieComercial,"Foto")+
    fact("E-mail comercial",f.emailComercial,"Foto")+fact("E-mail do produtor",f.emailProdutor,"Foto")+
    fact("Site comercial",f.siteComercial,"Foto")+fact("Site do produtor",f.siteProdutor,"Foto")+
    fact("Data de embalagem",f.data,src.data)+fact("Código de barras",f.barcode,src.barcode);
 }else if(category()==="unit"){
  facts+=fact("Peso da unidade",f.peso,src.peso)+fact("Código de barras",f.barcode,src.barcode)+
    fact("Produto",f.produto,src.produto)+fact("Data da embalagem",f.data,src.data);
 }else{
  facts+=fact("Peso identificado",f.peso,src.peso)+fact("Código de barras",f.barcode,src.barcode)+fact("Data",f.data,src.data);
 }
 return '<div class="vl2-facts">'+facts+'</div>';
}
function correctionPanel(){
 return '<details class="vl2-refine"><summary>Modelo identificado incorretamente?</summary>'+
  '<p class="vl2-refine-hint">Corrija apenas o modelo, caso o sistema tenha identificado o tipo errado. Não é preciso copiar dados da etiqueta.</p>'+
  '<div class="vl2-option-field"><span>Modelo da etiqueta</span>'+lookupPicker(kinds,"kind",state.identity.kind,"Selecionar modelo","identity")+'</div></details>'+
  '<details class="vl2-raw"><summary>Consultar texto extraído da foto</summary><pre>'+esc(state.text||"Nenhum texto foi reconhecido.")+'</pre></details>';
}
function diagnose(){
 const issues=computeIssues(),additional=[],f=state.fields,client=state.identity.client,expected=expectedCode(),model=state.identity.kind;
 const add=(type,title,body)=>additional.push({type,title,body});
 if(state.photo){
  if(!state.catalogLoaded)add("confirmar","Catálogo","Não foi possível consultar os padrões confirmados no banco de dados.");
  if(!f.barcode)add("confirmar","Código de barras","Não reconhecido; o cliente e o modelo não podem ser confirmados pelo EAN.");
  else if(!eanValid(f.barcode)){} // já sinalizado pelo validador
  else{
   const matched=state.matches.filter(x=>x.client===client);
   if(!matched.length)add("confirmar","Modelo do cliente","O código de barras não está vinculado ao cliente escolhido nas referências disponíveis. Pode exigir autorização de uso do código da fazenda.");
   else if(matched.length&&state.detected?.codeClients?.length>1&&!state.detected?.wordClients?.includes(client))add("confirmar","Cliente pelo código","EAN utilizado por mais de um cliente; a marca precisa ser confirmada na própria etiqueta.");
  }
  if(!state.identity.variety)add("confirmar","Variedade","Não foi possível confirmar a variedade por texto, sigla ou referência comercial.");
  if(model==="caixa"&&!state.identity.klass)add("confirmar","Classificação","A classe da caixa não foi identificada na foto nem no modelo do cliente.");
  if(model==="caixa"&&!f.ggn&&!f.cnpj)add("confirmar","Identificação do produtor","CNPJ ou GGN não foram reconhecidos; não é possível validar dados fixos do produtor.");
  if(/\b(?:LOTE|LOT)\b/i.test(state.text)&&!f.lote)add("confirmar","Lote","A palavra lote aparece na etiqueta, mas o número não foi recuperado.");
  if(!expected||!f.rastreio){} // o validador já registra a pendência
  if(["barcode","rastreio","cnpj","cnpjComercial","ggn"].some(key=>state.sources[key]==="Corrigido manualmente"))add("confirmar","Leitura retificada","Foi corrigido manualmente um identificador. Confira o número na foto antes de validar.");
 }
 const all=issues.concat(additional.map(x=>[x.type,x.title,x.body]));
 const errors=all.filter(x=>x[0]==="atencao"),pending=all.filter(x=>x[0]==="confirmar");
 const checks=[
  ...all.map(x=>({status:x[0]==="atencao"?"error":"pending",title:x[1],detail:x[2]})),
  ...(state.referenceChecks||[]).filter(x=>x.type==="ok").map(x=>({status:"ok",title:x.title,detail:x.body,reference:x.reference}))
 ];
 if(state.photo){
  if(f.barcode&&eanValid(f.barcode)&&state.matches.some(x=>x.client===client))checks.push({status:"ok",title:"Código de barras",detail:"EAN-13 validado e localizado na referência do cliente."});
  if(expected&&f.rastreio&&norm(expected)===norm(f.rastreio))checks.push({status:"ok",title:"Rastreabilidade",detail:"Código informado corresponde à sequência lida na etiqueta."});
  if(model)checks.push({status:"ok",title:"Tipo identificado",detail:nameOf(kinds,model)+" identificado na imagem ou no catálogo; confirme o aspecto do modelo."});
 }
 const status=!state.photo?"inicial":errors.length?"reprovado":pending.length?"pendente":"aprovado";
 const summary=status==="reprovado"
  ?errors.length+" divergência(s) detectada(s). "+errors.slice(0,2).map(x=>x[1]).join(" e ")+". Confira os itens antes de utilizar a etiqueta."
  :status==="pendente"?"A leitura ainda não permite validar todos os dados exigidos. "+pending.length+" item(ns) precisam de confirmação."
  :status==="aprovado"?"Os dados reconhecidos coincidem com as referências consultadas. A aplicação física e a ordem de produção ainda exigem conferência.":"Posicione as etiquetas na câmera para iniciar o diagnóstico.";
 return {status,summary,checks,errors:errors.length,pending:pending.length,ok:checks.filter(x=>x.status==="ok").length,referenceComplete:status==="aprovado"&&state.refsLoaded&&state.catalogLoaded};
}
function diagnosticV4(){
 const checks=[],f=state.fields||{},kind=state.identity.kind,unit=category()==="unit",box=category()==="box";
 const add=(status,title,detail,reference="")=>checks.push({status,title,detail,reference});
 const selected=state.identity.client,display=nameOf(clients,selected),matches=catalog.filter(x=>f.barcode&&x.barcode===digits(f.barcode));
 const documental=state.documental===true,needsClient=!documental||unit||state.pairedEvidence?.detected||matches.length>0;
 const owners=distinct(matches.map(x=>x.client));
 const ownerNames=owners.map(k=>nameOf(clients,k)).sort((a,b)=>a.localeCompare(b,"pt-BR"));
 const expected=expectedCode(),printed=f.rastreio||"",trace=parseTrace(printed);
 const scanned=Boolean(state.scanCompleted&&state.photo);
 if(!scanned)return {status:"inicial",ready:false,checks:[],errors:0,pending:0,ok:0,summary:""};
 const historical=(state.notebookReferences||[]).filter(x=>f.barcode&&digits(f.barcode)===x.barcode);
 if(historical.length&&!matches.length&&!unit){
  for(const h of historical)add("pending","Referência fotográfica do livro",h.description+" · GTIN "+h.barcode+" · "+h.varieties+". Confira na fotografia atual e confirme o modelo; o livro não substitui o cadastro oficial.","Livro de etiquetas aprovadas · "+h.source);
 }
 if(needsClient&&(!state.clientConfirmed||!selected))add("pending","Cliente","Confirme o cliente aplicável ao código EAN.");
 if(state.traceVisualCheck==="yes"&&printed&&trace&&!state.ocrConflicts.includes("rastreio"))
  add("ok","Leitura conferida na fotografia","O operador confirmou visualmente a sequência impressa "+printed+". Isso não comprova a correspondência com a ordem de produção.");
 if(state.traceVisualCheck==="no")add("pending","Leitura de rastreabilidade corrigida","O código precisou de intervenção humana. A leitura automática não é uma evidência independente.");

 if(documental?state.traceVisualCheck!=="yes":!expected)add("pending","Rastreabilidade de referência","Toque na rastreabilidade e confirme o código da etiqueta. A ordem de produção não é inferida da fotografia.");
 if(!kind)add("pending","Tipo de etiqueta","Não foi possível identificar o modelo com segurança. Selecione o tipo em Ajustar leitura.");
 if(kind&&state.detected?.kindConfidence==="low"&&!state.kindConfirmed)add("pending","Modelo sugerido pela forma","O formato da imagem sugere "+nameOf(kinds,kind)+", mas não há dados suficientes para diferenciar cumbuca e caixa com segurança. Confirme o modelo antes de aprovar.");
 if(category()==="other")add("pending","Modelo da etiqueta","O modelo informado não é identificado como etiqueta de caixa ou de cumbuca; exige uma regra específica de validação.");
 if(unit){
  const bars=state.barcodeBars||"",printedNumber=state.barcodePrinted||"",ean=f.barcode||"";
  if(!ean)add("pending","EAN-13","O código numérico da cumbuca não foi identificado; refaça a leitura da etiqueta.");
  else if(!eanValid(ean))add("error","EAN-13","O número "+ean+" não passa na validação do dígito verificador.");
  if(!bars)add("pending","Leitura das barras","Não foi possível decodificar as barras da imagem. Sem essa leitura, não é seguro afirmar que o código corresponde à numeração impressa.");
  if(!printedNumber)add("pending","Dígitos abaixo das barras","O leitor decodificou "+(bars||"as barras parcialmente")+", mas não conseguiu reconhecer separadamente os 13 algarismos que aparecem impressos sob elas. Sem essa segunda leitura, não há comparação entre barras e texto.");
  if(bars&&printedNumber){
   if(bars!==printedNumber)add("error","Barras e números diferentes","Código decodificado das barras: "+bars+" · número impresso na etiqueta: "+printedNumber+".");
   else add("ok","Barras e números","O leitor identificou "+bars+" nas barras e os mesmos 13 dígitos foram reconhecidos no texto impresso.");
  }
  if(ean&&eanValid(ean)){
   const catalogVarieties=distinct(matches.filter(x=>x.client===catalogClient(selected)).map(x=>x.variety).filter(Boolean));
   const observedVariety=state.detected?.identity?.variety||"";
   if(observedVariety&&catalogVarieties.length===1&&observedVariety!==catalogVarieties[0]){
    const verifiedBarcode=Boolean(state.barcodeBars&&state.barcodePrinted&&state.barcodeBars===state.barcodePrinted&&ean===state.barcodeBars);
    const strongPrintedVar=state.detected?.varietySource==="Texto ou código impresso"&&!state.ocrConflicts.includes("rastreio");
    add(verifiedBarcode&&strongPrintedVar?"error":"pending","Variedade associada ao EAN",
      "A sequência de rastreabilidade indica "+nameOf(varieties,observedVariety)+", enquanto o cadastro do EAN indica "+nameOf(varieties,catalogVarieties[0])+". "+
      (verifiedBarcode&&strongPrintedVar?"As duas evidências foram lidas; confira a etiqueta e o modelo autorizado.":"O código de barras ou o texto ainda precisam de confirmação independente. Não concluir divergência de variedade por inferência."));
   }
   const documentedClass=classFromCatalog(),readClass=state.identity.klass||"";
   if(documentedClass&&readClass&&readClass!==documentedClass)
    add(state.ocrConflicts.includes("classificacao")?"pending":"error","Classe incompatível com o EAN","Classe impressa: "+readClass+" · classe autorizada para este EAN e cliente: "+documentedClass+".","DOC.CQ.056 · EAN por cliente");
   else if(documentedClass&&readClass)
    add("ok","Classe e EAN","A classe impressa "+readClass+" confere com o catálogo do código.");
   if(selected?.startsWith("cia-"))add("pending","Padrão regional da CIA PA","O manual apresenta as unidades SP, RJ, PE e CE, mas o catálogo disponível não especifica a autorização do código por filial.");
   if(matches.length&&!state.clientConfirmed)add("ok","EAN cadastrado","EAN-13 "+ean+" consta no catálogo para "+ownerNames.join(" / ")+". A confirmação do destinatário real é independente.","DOC.CQ.056 · códigos por cliente");
    if(!matches.length){
     if(historical.length){for(const h of historical)add("pending","Referência fotográfica do livro",h.description+" · GTIN "+h.barcode+" · "+h.varieties+". Confirme os números na etiqueta atual, o modelo e o destinatário. Evidência histórica, não autorização automática.","Livro de etiquetas aprovadas · "+h.source);}
     else add("pending","EAN sem padrão aprovado","EAN-13 "+ean+" válido, mas não localizado no catálogo de clientes ou produtores autorizados.");
    }
   else if(selected&&state.clientConfirmed&&!owners.includes(catalogClient(selected))){
    add("error","EAN incompatível com o cliente","EAN-13 "+ean+" consta para "+ownerNames.join(", ")+", não para "+display+". Verifique se existe autorização expressa para uso do EAN da fazenda.");
   }else if(selected&&state.clientConfirmed){
    add("ok",owners.length>1?"EAN compartilhado autorizado":"EAN e cliente",
      owners.length>1?"EAN-13 "+ean+" é autorizado para "+ownerNames.join(" / ")+". Cliente confirmado pela ordem: "+display+". Compartilhamento permitido; o EAN sozinho não identifica a marca.":"EAN-13 "+ean+" cadastrado para "+display+".","DOC.CQ.056 · códigos por cliente");
    // A marca impressa, quando realmente lida, é evidência independente do EAN.
    const marcas=distinct((state.detected?.wordClients||[]).map(catalogClient).filter(Boolean));
    if(marcas.length===1&&selected&&state.clientConfirmed){
      if(marcas[0]===catalogClient(selected))add("ok","Marca e cliente","Marca "+display+" reconhecida na foto e correspondente "+(state.clientFromCatalog?"ao catálogo.":"à ordem."));
      else add("error","Marca divergente do cliente","Marca da fotografia: "+nameOf(clients,marcas[0])+" · cliente da ordem: "+display+". A divergência é da marca, não do compartilhamento de EAN.");
    }else if(marcas.length>1)add("pending","Marcas diferentes na foto","Há mais de uma marca identificada; confira as etiquetas antes da conclusão.");
   }
  }
 }else if(box){
  // Etiquetas de caixa não exigem código de barras.
  if(f.barcode&&eanValid(f.barcode)&&catalog.some(x=>x.barcode===f.barcode)){
   if(state.clientConfirmed&&selected&&!owners.includes(catalogClient(selected)))add("error","EAN incompatível com o cliente","Código "+f.barcode+" cadastrado para "+ownerNames.join(" / ")+", não para "+display+".","DOC.CQ.056 · catálogo EAN");
   else add("ok","Código complementar","EAN consta no catálogo; não é obrigatório para etiqueta de caixa.","DOC.CQ.056 · catálogo EAN");
  }
 }
 if(printed){
  if(!trace)add("error","Formato de rastreabilidade","O código impresso "+printed+" não segue o formato R-ANO-ÁREA/VÁLVULA-DDMM-MÉTODO-SIGLA.");
  else if(!varieties.some(v=>v[2]===trace.variety))add("pending","Sigla desconhecida","A sigla '"+trace.variety+"' não foi encontrada no glossário; confira a impressão e a referência atualizada do produtor.");
  if(expected){
   if(!codeMatchesReference(expected,printed))
    add(state.ocrConflicts.includes("rastreio")?"pending":"error","Rastreabilidade divergente","Etiqueta: "+printed+" · ordem de produção: "+expected+".","DOC.CQ.056, pp. 2–3, 7");
   else add("ok","Rastreabilidade",unit?"Ano, área/válvula, data e variedade conferem com a ordem. A pesagem impressa segue um código válido do manual e não exige identificação de caixa da cumbuca.":"O código impresso confere integralmente com a ordem de produção: "+expected+".");
  }
 }else add("pending","Código impresso não legível","A rastreabilidade de referência foi informada, mas a câmera não conseguiu ler a sequência impressa na etiqueta. São duas fontes diferentes; sem a leitura da foto, não é possível confirmar que coincidem.");
 const photoVar=state.detected?.printedNameVariety||"",referenceVar=expectedVariety();
 const printedVar=trace?varieties.find(v=>v[2]===trace.variety)?.[0]||"":"";
 if(photoVar&&printedVar&&photoVar!==printedVar)
   add("error","Variedade e sigla","O nome da uva identificado na etiqueta é "+nameOf(varieties,photoVar)+", mas a rastreabilidade termina em "+trace.variety+" ("+nameOf(varieties,printedVar)+").");
 else if(photoVar&&printedVar)add("ok","Variedade e sigla",nameOf(varieties,photoVar)+" corresponde à sigla "+trace.variety+" no manual.","DOC.CQ.056, p. 5");
 else if(photoVar)add("ok","Variedade identificada",nameOf(varieties,photoVar)+" reconhecida no texto da etiqueta.");
 else if(printedVar)add("ok","Sigla reconhecida",trace.variety+" corresponde a "+nameOf(varieties,printedVar)+" no manual.");
 else add("pending","Variedade","Não foi possível confirmar nome e sigla da uva na fotografia.");
 if(referenceVar&&((photoVar&&photoVar!==referenceVar)||(printedVar&&printedVar!==referenceVar)))
   add("error","Variedade da ordem de produção","A referência exige "+nameOf(varieties,referenceVar)+", mas a sigla impressa corresponde a "+nameOf(varieties,printedVar||photoVar)+".");
 const validateDate=(d,m,y)=>{const dt=new Date(Number(y),Number(m)-1,Number(d));return dt.getFullYear()===Number(y)&&dt.getMonth()===Number(m)-1&&dt.getDate()===Number(d);};
 if(trace){
  const year=2000+Number(trace.year);
  if(!validateDate(trace.day,trace.month,year))add("error","Data codificada","Dia e mês inválidos no código de rastreabilidade: "+trace.day+"/"+trace.month+"/"+year+".");
 }
 const datePhoto=state.detected?.printedDate||"";
 if(datePhoto){
  const dd=datePhoto.split("/");
  if(dd.length===3&&!validateDate(dd[0],dd[1],dd[2]))add("error","Data de embalagem","A data impressa "+datePhoto+" não é válida.");
  else if(trace&&datePhoto!==trace.day+"/"+trace.month+"/20"+trace.year)add(state.ocrConflicts.includes("data")?"pending":"error","Data divergente","Data impressa: "+datePhoto+" · data na rastreabilidade: "+trace.day+"/"+trace.month+"/20"+trace.year+".");
  else if(trace)add("ok","Data","A data "+datePhoto+" coincide com a data codificada na rastreabilidade.");
 }else if(unit)add("pending","Data impressa","A data de embalagem não foi lida separadamente. O dia e o mês do código não comprovam, por si sós, que a data impressa está correta.");
 if(unit){
  const weights=distinct(matches.filter(x=>!selected||x.client===selected).map(x=>x.weight));
  const expectation=kind.includes("250")?"250":kind.includes("500")?"500":weights.length===1?weights[0]:"";
  if(expectation&&state.detected?.weightPhoto){
    const observed=digits(state.detected.weightPhoto);
    if(observed!==expectation)add("error","Peso da cumbuca","Etiqueta: "+state.detected.weightPhoto+" · modelo: "+expectation+" g.");
    else add("ok","Peso da unidade","Peso impresso confere com "+expectation+" g.");
  }else if(!expectation)add("pending","Peso / modelo da cumbuca","Peso da cumbuca não pôde ser confirmado. Confira 250 g ou 500 g conforme o modelo aprovado.");
 }
 if(box){
  const model=state.detected?.boxModel;
  if(model&&/\bSACOLA\b/.test(norm(state.text))&&model.package!=="10")
   add("error","Embalagem incompatível","A etiqueta menciona sacola, mas o código de modelo indica outra embalagem.");
  if(model){
   const colors={V:"verde",P:"preta",PA:"parda"};
   const title="Código da cor da caixa";
   add("ok",title,model.color+" corresponde à caixa "+colors[model.color]+" no manual. Essa verificação identifica a sigla impressa; não confirma a cor física da caixa.","DOC.CQ.056, p. 5–6");
   const codeVar=varieties.find(v=>v[2]===model.variety)?.[0]||"";
   if(!codeVar)add("pending","Sigla de variedade no modelo","A sigla "+model.variety+" não consta no glossário consultado.");
   else if(state.detected?.identity?.variety&&state.detected.identity.variety!==codeVar)
     add("error","Modelo e variedade","O código "+model.code+" indica "+nameOf(varieties,codeVar)+", enquanto o nome impresso indica "+nameOf(varieties,state.detected.identity.variety)+".");
   if(state.detected?.weightPhoto){
    const kg=Number(state.detected.weightPhoto.match(/[\d,.]+/)?.[0]?.replace(",",".")||0);
    const modelKg=model.weight==="80"?8:5;
    if(/\bKG\b/i.test(state.detected.weightPhoto)&&kg!==modelKg)
     add("error","Peso da caixa","No código "+model.code+" o peso é "+modelKg+" kg, mas o rótulo indica "+state.detected.weightPhoto+".");
   }
   const printedColor=norm(state.text).match(/(?:COR\s*(?:DA\s*CAIXA)?|CAIXA\s*COR)\s*[:\-]?\s*(VERDE|PRETA|PARDA)\b/)?.[1]||"";
   if(printedColor&&printedColor!==colors[model.color].toUpperCase())
    add("error","Cor indicada no rótulo","O texto diz "+printedColor+", porém a sigla "+model.color+" corresponde a "+colors[model.color]+".");
   const pack={10:"sacola",20:"cumbuca de 500 g",21:"cumbuca de 250 g"}[model.package];
   add("ok","Modelo da embalagem",model.market+" · "+model.weight+" · "+model.variety+" · "+model.package+" identifica "+pack+" pelo glossário, sem exigir preenchimento manual.","DOC.CQ.056, p. 3, 5");
  }else if(/\b(?:MEI|EX)\s*[-]?\s*[A-Z]{1,3}\d{2}[A-Z]{2,3}\d{2}\b/.test(norm(state.text)))
   add("pending","Código do modelo da caixa","Há um código de modelo, mas o texto não corresponde ao glossário. Confira a impressão ou refaça a leitura.");
  const chosenClass=effectiveClass(),readClass=state.identity.klass||"";
  if(!chosenClass&&documental&&readClass&&classes.includes(readClass)&&readClass!=="Outra")add("ok","Classificação no padrão","Classe "+readClass+" reconhecida no glossário. A ordem não foi comparada.");
  else if(!chosenClass&&!documental)add("pending","Classificação da ordem","Confirme a classificação da ordem.");
  if(documental&&readClass==="Outra")add("pending","Classificação sem padrão","A classe precisa constar no padrão aprovado.");
  if(!readClass)add("pending","Classificação impressa","Classe ainda não identificada. Reexamine a fotografia.");
  
  else if(chosenClass&&readClass!==chosenClass)
   add(state.ocrConflicts.includes("classificacao")?"pending":"error","Classificação divergente","Caixa impressa: "+readClass+" · ordem de produção: "+chosenClass+".");
  else if(chosenClass)add("ok","Classificação","A caixa indica "+readClass+", conforme a ordem de produção.");
  const same=matches.filter(x=>x.client===catalogClient(selected));
  const classesFromCatalog=distinct(same.map(x=>x.klass).filter(Boolean));
  if(readClass&&classesFromCatalog.length===1&&classesFromCatalog[0]!==readClass)
   add("error","Padrão do cliente","O cadastro do cliente exige "+classesFromCatalog[0]+", enquanto a caixa indica "+readClass+".");
  if(!state.refsLoaded)add("pending","Cadastro institucional","A base privada de produtores está indisponível; GGN/CNPJ/endereço não podem ser validados.");
  else {
   const ref=registryAudit();state.referenceChecks=ref.rows;state.referenceProducer=ref.producer;state.referenceMerchant=ref.merchant;
   for(const row of ref.rows){
    const name=norm(row.title);
    const conflict=state.ocrConflicts.some(k=>name.includes(norm(k))||
      (k==="cnpjComercial"&&name.includes("CNPJ"))||
      (k==="ggnComercial"&&name.includes("GGN"))||
      (k==="glnComercial"&&name.includes("GLN")));
    if(row.type==="atencao"){
     const uncertainCnpj=/CNPJ/.test(name)&&(name.includes("COMERCI")?candidateCnpj("cnpjComercial"):candidateCnpj("cnpj"));
     add(conflict||uncertainCnpj?"pending":"error",row.title,row.body+(conflict?" · Leituras diferentes nas regiões da foto.":uncertainCnpj?" · Possível troca de caracteres; confira na foto.":""),row.reference);
    }
    else if(row.type==="confirmar")add("pending",row.title,row.body,row.reference);
    else if(row.type==="ok")add("ok",row.title,row.body,row.reference);
   }
   if(!ref.producer)add("pending","Produtor da caixa","Não foi possível identificar e validar o produtor com uma referência documental.");
   if(!ref.merchant)add("pending","Comercializador da caixa","Não foi possível identificar e validar a empresa responsável pela comercialização.");
  }
  if(f.cnpj&&!validCnpj(f.cnpj))add(state.ocrConflicts.includes("cnpj")||candidateCnpj("cnpj")?"pending":"error","CNPJ do produtor","CNPJ reconhecido: "+f.cnpj+". Confira o número completo e o dígito verificador.");
  if(f.cnpjComercial&&!validCnpj(f.cnpjComercial))add(state.ocrConflicts.includes("cnpjComercial")||candidateCnpj("cnpjComercial")?"pending":"error","CNPJ comercial","CNPJ reconhecido: "+f.cnpjComercial+". Dígito verificador não confere.");
  if(f.ggn&&digits(f.ggn).length!==13)add(state.ocrConflicts.includes("ggn")?"pending":"error","GGN do produtor","Lidos "+digits(f.ggn).length+" dígitos; o manual registra 13.");
  if(f.ggnComercial&&digits(f.ggnComercial).length!==13)add(state.ocrConflicts.includes("ggnComercial")?"pending":"error","GGN do comerciante","Lidos "+digits(f.ggnComercial).length+" dígitos no campo comercial; confira os 13 dígitos.");
  if(/\bGLN\b/i.test(state.text)&&!f.gln&&!f.glnComercial)add("pending","GLN ilegível","Há indicação de GLN na etiqueta, mas os dígitos não foram reconhecidos com segurança.");
 }
 for(const code of (state.codeEvidence||[]).filter(x=>/qr|data.matrix|code.128|pdf.?417/.test(x.format)||/^https?:\/\//i.test(x.value))){
  const traces=ocrTraceCandidates(code.value),observed=state.fields?.rastreio||"";
  if(traces.length&&observed)add(traces.includes(observed)?"ok":"error","QR Code × rastreabilidade","QR: "+traces.join(" / ")+" · etiqueta: "+observed+".");
  else add("pending","Código codificado reconhecido","Formato: "+code.format+" · conteúdo: "+code.value.slice(0,140)+". Sem regra ou referência independente, a decodificação não comprova conformidade.");
 }
 if(distinct((state.codeEvidence||[]).map(x=>x.ean)).length>1)
  add("pending","Múltiplos EAN na foto","Foram decodificados EANs diferentes. Identifique cada etiqueta antes de aprovar.");
 const pair=state.pairedEvidence;
 if(pair?.detected){
  const a=parseTrace(pair.box.trace),b=parseTrace(pair.unit.trace);
  if(!a||!b)add("pending","Rastreabilidade caixa × cumbuca","Uma das etiquetas não teve o código lido com segurança. Não é permitido preencher um código a partir do outro.");
  else{
   const same=a.year===b.year&&a.areaValve===b.areaValve&&a.day===b.day&&a.month===b.month&&a.variety===b.variety;
   add(same?"ok":"error","Caixa × cumbuca · rastreabilidade",
    "Caixa: "+pair.box.trace+" · cumbuca: "+pair.unit.trace+(same?" · Ano, identificação, data e variedade coincidem; a modalidade pode ser distinta.":" · Os identificadores não coincidem; confira o par e a ordem de produção."));
  }
  if(pair.box.variety&&pair.unit.variety)
   add(pair.box.variety===pair.unit.variety?"ok":"error","Variedade caixa × cumbuca",
    "Caixa: "+nameOf(varieties,pair.box.variety)+" · cumbuca: "+nameOf(varieties,pair.unit.variety)+".");
  else add("pending","Variedade nas duas etiquetas","Não foi possível identificar a variedade em ambos os rótulos independentemente.");
  const ean=pair.unit.ean,bars=state.barcodeBars||"",printed=state.barcodePrinted||"";
  if(!ean||!eanValid(ean))add("pending","EAN da cumbuca","O EAN-13 não foi decodificado e confirmado nesta etiqueta.");
  else{
   if(!bars)add("pending","Barras da cumbuca","Os 13 dígitos podem estar no texto, mas as barras não foram decodificadas.");
   if(!printed)add("pending","Números abaixo das barras","Não foi possível reconhecer separadamente os 13 dígitos impressos.");
   if(bars&&printed)add(bars===printed?"ok":"error","EAN impresso × barras","Barras: "+bars+" · impresso: "+printed+".");
   if(state.clientConfirmed&&selected){
    const authorized=distinct(catalog.filter(x=>x.barcode===ean).map(x=>x.client));
    add(authorized.includes(catalogClient(selected))?"ok":authorized.length?"error":"pending",
     "EAN × cliente da ordem",authorized.includes(catalogClient(selected))?"EAN "+ean+" pertence aos padrões autorizados para "+nameOf(clients,selected)+".":"EAN "+ean+" cadastrado para "+authorized.map(x=>nameOf(clients,x)).join(" / ")+"; cliente da ordem: "+nameOf(clients,selected)+".");
   }
  }
  if(pair.unit.date){
   const parts=pair.unit.date.split("/");
   if(parts.length===3&&!validateDate(parts[0],parts[1],parts[2]))
    add("error","Data de embalagem da cumbuca","Data inválida: "+pair.unit.date+".");
   else if(b&&pair.unit.date!==b.day+"/"+b.month+"/20"+b.year)
    add("pending","Data da cumbuca × código","Data impressa: "+pair.unit.date+" · data do código: "+b.day+"/"+b.month+"/20"+b.year+". Não assumir que essas datas representam o mesmo evento sem regra documental.");
   else add("ok","Data da cumbuca","Data impressa reconhecida: "+pair.unit.date+".");
  }else add("pending","Data da cumbuca","Não foi possível ler a data impressa na etiqueta menor.");
 }else if(state.pairRequested)add("pending","Duas etiquetas não separadas",
  "A fotografia contém um par solicitado, mas caixa e cumbuca não foram reconhecidas independentemente. "+(pair?.reason||"Refaça a foto ou amplie a região."));
 // Modelo de caixa reconhecido não autoriza aprovação se campos essenciais do rótulo
 // deixaram de ser extraídos na foto. Ausência de leitura é PENDÊNCIA, nunca "correto".
 if(box&&(state.detected?.boxModel||state.pairedEvidence?.detected)){
  if(!state.detected?.weightPhoto)add("pending","Peso da caixa na fotografia","O modelo informa a pesagem, mas o peso impresso não foi reconhecido separadamente.");
  if(!f.cnpj)add("pending","CNPJ do produtor na fotografia","O leitor não recuperou os 14 dígitos do produtor. Confira a foto ampliada.");
  if(!f.cnpjComercial)add("pending","CNPJ do comercializador na fotografia","O leitor não recuperou os 14 dígitos da empresa comercializadora.");
  if(!/\bPRODUZIDO\s+POR\b/.test(norm(state.text)))add("pending","Seção Produzido por","Não foi possível ler o título e os dados do produtor nesta foto.");
  if(!/\bCOMERCIALIZADO\s+POR\b/.test(norm(state.text)))add("pending","Seção Comercializado por","Não foi possível ler o título e os dados da empresa comercializadora.");
 }
 if(/\bQR\s*(?:CODE|CODIGO)?\b/.test(norm(state.text))&&!(state.codeEvidence||[]).some(x=>/qr/.test(x.format)))
  add("pending","QR Code não decodificado","A foto menciona um QR Code, mas a câmera não conseguiu recuperar seu conteúdo.");
 if(state.ocrConflicts.length)add("pending","Leituras diferentes na fotografia","O reconhecimento encontrou valores conflitantes para: "+state.ocrConflicts.join(", ")+". É necessário conferir a foto antes de aprovar.");
 if(state.ocrFailed||!state.text)add("pending","Leitura incompleta","Use Reler foto para complementar os dados reconhecidos.");
 for(const k of ["barcode","rastreio","cnpj","cnpjComercial","ggn"])
  if(state.sources[k]==="Corrigido manualmente")add("pending","Identificador ajustado","O campo "+k+" foi alterado manualmente. Uma nova leitura da foto é necessária para aprovação automática.");
 const critical=checks.filter(x=>x.status==="error"),pending=checks.filter(x=>x.status==="pending");
 const ready=Boolean(state.photo&&state.scanCompleted&&(!needsClient||state.clientConfirmed)&&kind&&(documental?state.traceVisualCheck==="yes"&&trace&&(!box||readClassForDocumental()):expected&&(!box||effectiveClass())));
 function readClassForDocumental(){return classes.includes(state.identity.klass)&&state.identity.klass!=="Outra";}
 const status=critical.length?"reprovado":!ready?"coleta":pending.length?"pendente":"aprovado";
 const summary=status==="coleta"?(documental?"Confirme os campos sinalizados na etiqueta.":"Confirme as referências necessárias da ordem de produção."):
 status==="reprovado"?"Foram identificadas "+critical.length+" divergência(s) entre a etiqueta e as referências consultadas.":
 status==="pendente"?"A imagem ou o cadastro não permitem concluir a conferência com segurança. Revise os itens pendentes.":
 "Os identificadores lidos coincidem com as referências disponíveis. O resultado digital está apto para confirmação e registro.";
 return {status,summary,checks,errors:critical.length,pending:pending.length,ok:checks.filter(x=>x.status==="ok").length,ready,referenceComplete:ready&&status==="aprovado"};
}
// Painel único: valores da foto, não valores copiados do catálogo.
function visualLabel(report){
 const f=state.fields||{},d=state.detected||{},box=category()==="box",unit=category()==="unit";
 const checks=report.checks||[],used=new Set(),records=[];
 const production=/^(Cliente|Classificação da ordem)$/i;
 const add=(label,value,pattern,key="",full=false)=>{
  const rows=checks.filter((x,i)=>!used.has(i)&&!production.test(x.title)&&pattern.test(x.title)&&(used.add(i),true));
  if(!value&&!rows.length)return;
  records.push({label,value,rows,key,full});
 };
 add("Variedade",d.printedNameVariety?nameOf(varieties,d.printedNameVariety):d.track?.variety?d.track.variety:"",/variedade|sigla/i,"",true);
 add("Classe",state.identity.klass||d.identity?.klass,/classifica|classe|padrão do cliente/i,"klass");
 add("Peso líquido",d.weightPhoto,/peso/i);
 add("Modelo",d.boxModel?.code||"",/modelo|tipo de etiqueta|embalagem|cor indicada|cor da caixa/i);
 add("Data impressa",d.printedDate,/data(?!.*cadastr)/i);
 add("Rastreabilidade",f.rastreio,/rastreabilidade|código impresso|identificador ajustado|leitura conferida na fotografia/i,"rastreio",true);
 if(unit||f.barcode&&catalog.some(x=>x.barcode===f.barcode))add("EAN-13",state.barcodePrinted||f.barcode,/ean|barras|dígitos abaixo|código complementar/i,"",true);
 if(box){
  add("Produzido por",f.produtor||"",/produtor identificado|produtor da caixa|seção produzido por/i,"produtor",true);
  add("CNPJ",f.cnpj?formatCnpj(f.cnpj):"",/cnpj do produtor/i,"cnpj");
  add("GGN",f.ggn,/ggn do produtor|produtor e ggn|ggn compartilhado|ggn sem referência/i,"ggn");
  add("GLN",f.gln,/gln do produtor/i,"gln");
  add("Endereço",f.enderecoProdutor,/endereç.*produtor/i,"enderecoProdutor",true);
  add("CEP",f.cepProdutor?f.cepProdutor.replace(/^(\d{5})(\d{3})$/,"$1-$2"):"",/cep do produtor/i,"cepProdutor");
  add("Coordenadas", f.geoProdutor,/coordenadas do produtor/i,"geoProdutor",true);
  add("Comercializado por",f.comercializado||"",/comercializado por|comercializador da caixa|seção comercializado por/i,"comercializado",true);
  add("CNPJ comercial",f.cnpjComercial?formatCnpj(f.cnpjComercial):"",/cnpj.*comerci/i,"cnpjComercial");
  add("GGN comercial",f.ggnComercial,/ggn.*comerci/i,"ggnComercial");
  add("GLN comercial",f.glnComercial,/gln.*comerci/i,"glnComercial");
  add("Endereço comercial",f.enderecoComercial,/endereç.*comerci/i,"enderecoComercial",true);
  add("CEP comercial",f.cepComercial?f.cepComercial.replace(/^(\d{5})(\d{3})$/,"$1-$2"):"",/cep.*comerci/i,"cepComercial");
  add("Coordenadas comerciais",f.geoComercial,/coordenadas.*comerci/i,"geoComercial",true);
  add("Inscrição estadual",f.ieProdutor,/inscrição estadual do produtor/i);
  add("IE comercial",f.ieComercial,/inscrição estadual do comercializador/i);
  add("E-mail / site",[f.emailProdutor,f.siteProdutor].filter(Boolean).join(" · "),/e-mail do produtor|site do produtor/i,"",true);
  add("Contato comercial",[f.emailComercial,f.siteComercial].filter(Boolean).join(" · "),/e-mail comercial|site comercial/i,"",true);
 }
 const remaining=checks.filter((x,i)=>!used.has(i)&&!production.test(x.title)&&x.status!=="ok");
 for(const x of remaining)records.push({label:x.title,value:"",rows:[x],key:"",full:true});
 state.visualRecords=records;
 const compact=x=>{
  if(!x)return "";
  const m=x.detail.match(/(?:impresso|impressa|lido|etiqueta)\s*:\s*([^·;]+)\s*[·;]\s*(?:cadastro[^:]*|referência[^:]*|ordem[^:]*|cadastrado[^:]*)\s*:\s*([^.;]+)/i);
  return m?m[1].trim()+" ≠ "+m[2].trim():x.title;
 };
 const tile=(v,i)=>{
  const issue=v.rows.find(x=>x.status==="error")||v.rows.find(x=>x.status==="pending");
  const status=issue?.status==="error"?"error":!v.value||issue?.status==="pending"||v.key==="rastreio"&&state.traceVisualCheck!=="yes"?"pending":v.rows.length?"ok":"neutral";
  const candidate=["cnpj","cnpjComercial"].includes(v.key)?candidateCnpj(v.key):"";
  const display=v.value||(candidate?formatCnpj(candidate)+" (sugestão)":"Não lido");
  const marker={error:"×",pending:"?",ok:"✓",neutral:"–"}[status];
  return '<div class="vl5-field vl5-'+status+(v.full?' vl5-wide':'')+'"><small>'+esc(v.label)+'</small><strong>'+esc(display)+'</strong>'+
   (v.rows.length||v.key?'<button type="button" class="vl5-mark" data-vl5-field="'+i+'" aria-label="'+esc(v.label+' · '+({error:"divergente",pending:"a conferir",ok:"conforme",neutral:"sem referência"}[status]))+'">'+marker+'</button>':'<span class="vl5-mark">'+marker+'</span>')+
   (v.key==="rastreio"&&state.traceVisualCheck!=="yes"?'<span class="vl5-reason">Confirme na foto</span>':v.key==="rastreio"&&status==="ok"&&state.documental?'<span class="vl6-human">Conferido pelo operador</span>':issue&&status==="error"?'<span class="vl5-reason">'+esc(compact(issue))+'</span>':'')+
   (candidate?'<button type="button" class="vl5-fix" data-vl4-cnpj="'+v.key+'" data-value="'+esc(candidate)+'">Confere na foto?</button>':'')+'</div>';
 };
 const status=report.errors?"error":report.status==="aprovado"?"ok":"pending";
 const title=status==="error"?"REPROVADA":status==="ok"?(state.documental?"APROVADA · DOCUMENTAL":"APROVADA NA ANÁLISE"):"A CONFERIR";
 const order=checks.filter(x=>production.test(x.title)||/^(Tipo de etiqueta|Modelo sugerido pela forma)$/.test(x.title));
 return '<div class="vl3-verdict vl3-'+status+'" role="status"><div><strong>'+title+'</strong></div><span>'+report.errors+' erro(s) · '+report.pending+' pendência(s)</span></div>'+
 '<section class="vl3-label vl5-paper" aria-label="Reconstrução da etiqueta"'+(state.labelTint!==""&&state.labelTint!=null?' style="--label-hue:'+Number(state.labelTint)+'"':'')+'><header><b>'+esc(box?"ETIQUETA DE CAIXA":unit?"ETIQUETA DE CUMBUCA / CINTA":"ETIQUETA · MODELO A CONFIRMAR")+'</b><small>VITRA</small></header><div class="vl5-fields">'+records.map(tile).join("")+'</div></section>'+
 '<div id="vl5-inspect" hidden></div>'+
 (order.length?'<button type="button" class="vl5-order-trigger" data-vl5-order>Confirmar identificação <span>'+order.length+' →</span></button>':'')+
 '<div class="vl5-legend"><span>✓ Conforme</span><span>× Divergente</span><span>? A conferir</span><span>– Sem parecer</span></div>';
}
function inspectVisualField(index){
 const v=state.visualRecords?.[index],p=el("vl5-inspect");if(!v||!p)return;
 p.hidden=false;
 const editable=["rastreio","klass","produtor","comercializado","cnpj","cnpjComercial","enderecoProdutor","enderecoComercial","cepProdutor","cepComercial","geoProdutor","geoComercial","ggn","ggnComercial","gln","glnComercial"].includes(v.key);
 const controls=editable?'<div class="vl6-edit">'+(state.url?'<img class="vl6-original" src="'+esc(state.url)+'" alt="Fotografia original da etiqueta">':"")+'<label>Confira na etiqueta original'+(v.key==="klass"?'<select id="vl6-value">'+opts(classes.map(x=>[x,x]),state.identity.klass,"Selecione a classe lida")+'</select>':'<input id="vl6-value" value="'+esc(v.value||"")+'" autocomplete="off" spellcheck="false">')+'</label><button type="button" data-vl6-confirm="'+esc(v.key)+'">Confirmar leitura</button></div>':"";
 p.innerHTML='<div class="vl5-inspect-head"><b>'+esc(v.label)+'</b><button type="button" data-vl5-close aria-label="Fechar">×</button></div>'+v.rows.map(x=>'<div class="vl5-inspect-row"><b>'+({error:"×",pending:"?",ok:"✓"}[x.status]||"–")+' '+esc(x.title)+'</b><span>'+esc(x.detail)+'</span>'+(x.reference?'<small>'+esc(x.reference)+'</small>':'')+'</div>').join("")+controls;
 p.scrollIntoView({block:"nearest",behavior:"smooth"});
}
function confirmVisualCandidate(e){
 const confirmation=e.target.closest?.("[data-vl6-confirm]");
 if(confirmation){const key=confirmation.dataset.vl6Confirm,raw=el("vl6-value")?.value?.trim()||"";if(!raw)return;
  const record=state.visualRecords?.find(x=>x.key===key);if(!record)return;
  if(key==="rastreio"&&!parseTrace(raw)){notice("Confira o formato da rastreabilidade.",true);return;}
  if(key==="klass"&&!classes.includes(raw))return;
  if(/^cnpj/.test(key)&&!validCnpj(raw)){notice("CNPJ inválido; confira todos os dígitos.",true);return;}
  if(/^(ggn|gln)/.test(key)&&digits(raw).length!==13){notice("Confira os 13 dígitos do identificador.",true);return;}
  if(/^cep/.test(key)&&digits(raw).length!==8){notice("Confira os oito dígitos do CEP.",true);return;}
  const value=/^(cnpj|ggn|gln|cep)/.test(key)?digits(raw):key==="rastreio"?norm(raw).replace(/\s/g,""):raw;
  if(key==="klass"){state.identity.klass=value;state.classVisual=true;}else{state.fields[key]=value;state.sources[key]="Confirmado visualmente pelo operador";}
  if(key==="rastreio"){state.traceVisualCheck="yes";state.ocrConflicts=state.ocrConflicts.filter(x=>x!=="rastreio");const track=parseTrace(value);if(state.detected)state.detected.track=track;const variety=varieties.find(x=>x[2]===track?.variety)?.[0];if(variety&&!state.detected?.printedNameVariety)state.identity.variety=variety;}
  if(key==="klass")state.ocrConflicts=state.ocrConflicts.filter(x=>x!=="classificacao");
  if(["cnpj","cnpjComercial","ggn","ggnComercial","gln","glnComercial"].includes(key))state.ocrConflicts=state.ocrConflicts.filter(x=>x!==key);
  state.reviewRequested=false;state.reviewed=false;showResult();return;
 }
 const field=e.target.closest?.("[data-vl5-field]");if(field){inspectVisualField(Number(field.dataset.vl5Field));return;}
 if(e.target.closest?.("[data-vl5-new]")){if(state.processing||state.saving||state.sampleSaving)return;const capture=el("vl2-results")?.closest(".vl2")?.querySelector(".vl2-capture");if(capture){capture.open=true;capture.scrollIntoView({block:"nearest",behavior:"smooth"});}return;}
 if(e.target.closest?.("[data-vl5-close]")){const p=el("vl5-inspect");if(p)p.hidden=true;return;}
 if(e.target.closest?.("[data-vl5-order]")){const p=el("vl5-order");if(p){p.hidden=!p.hidden;if(!p.hidden)p.scrollIntoView({block:"nearest",behavior:"smooth"});}return;}
 const order=e.target.closest?.("[data-vl4-order-class]");
 if(order){const v=order.dataset.vl4OrderClass;if(v===state.identity.klass&&classes.includes(v)){state.expected.klass=v;state.reviewRequested=false;state.reviewed=false;showResult();}return;}
 const b=e.target.closest?.("[data-vl4-cnpj]");if(!b)return;
 const key=b.dataset.vl4Cnpj,value=b.dataset.value;
 if(!["cnpj","cnpjComercial"].includes(key)||candidateCnpj(key)!==value||!validCnpj(value))return;
 state.fields[key]=value;state.sources[key]="Confirmado visualmente pelo operador";
 state.reviewRequested=false;state.reviewed=false;showResult();
}
function showResult(){
 const root=el("vl2-results");if(!root)return;
 const shell=root.closest(".vl2");shell?.classList.toggle("vl2-has-result",Boolean(state.photo&&state.scanCompleted));
 const capture=shell?.querySelector("details.vl2-capture");if(capture)capture.open=!state.scanCompleted;
 if(!state.photo||!state.scanCompleted){
  root.innerHTML='<div class="vl2-welcome"><strong>'+esc(state.sourceFile?"Foto preparada para análise":"Comece pela fotografia")+'</strong><p>'+esc(state.sourceFile?"Toque em Analisar foto inteira para reconhecer os dados impressos, ou utilize o recorte opcional.":"Escolha uma fotografia ou abra a câmera traseira. O VITRA lê os dados da etiqueta; você informa apenas cliente e rastreabilidade da produção.")+'</p></div>';
  return;
 }
 if(state.analysisError&&!state.text&&!state.barcodeBars){
  root.innerHTML='<section class="vl2-reading-failure" role="status"><strong>Não foi possível ler esta etiqueta</strong><p>'+esc(state.analysisError)+'</p><p>A foto continua disponível. Confira a orientação, aproxime a etiqueta ou tente novamente.</p><button type="button" id="vl2-retry-read">Tentar leitura novamente</button><button type="button" id="vl2-deep-failure" class="vl2-retry-deep">Reexaminar em alta resolução</button></section>'+
   (!ctx?.canAction?.("label_save")?'<p class="vl2-hint">Consulta sem permissão para registrar.</p>':state.sampleSaved?'<p class="vl2-hint">Fotografia registrada como amostra pendente, sem aprovação.</p>':'<details class="vl2-refine vl2-sample"><summary>Guardar esta etiqueta para ampliar o catálogo</summary><p class="vl2-refine-hint">A foto fica armazenada para estudo. Nenhuma informação ilegível será aprovada.</p><button type="button" id="vl2-save-sample" class="vl2-evaluate">Registrar amostra sem aprovação</button></details>');
  el("vl2-retry-read")?.addEventListener("click",()=>{if(!state.photo||state.processing)return;state.processing=true;readPhoto().finally(()=>{state.processing=false;});});
  el("vl2-deep-failure")?.addEventListener("click",()=>{if(!state.photo||state.processing)return;state.processing=true;readPhoto(true).finally(()=>{state.processing=false;});});
  el("vl2-save-sample")?.addEventListener("click",saveSample);
  return;
 }
 const report=diagnosticV4();state.diag=report;
 const kind=state.identity.kind,name=nameOf(kinds,kind);
 const initial=state.identity.variety?nameOf(varieties,state.identity.variety):(state.fields.produto||"Variedade não determinada");
 const f=state.fields,code=f.barcode||"Não identificado",box=category()==="box",unit=category()==="unit";
 const owners=distinct(catalog.filter(x=>x.barcode===code).map(x=>x.client));
 const ownerNames=owners.map(x=>nameOf(clients,x)).sort((a,b)=>a.localeCompare(b,"pt-BR"));
 const codeContext=owners.length>1?"EAN compartilhado por "+ownerNames.join(" / ")+". "+(state.clientConfirmed&&owners.includes(catalogClient(state.identity.client))?"Cliente confirmado pela ordem: "+nameOf(clients,state.identity.client)+". Compartilhamento não é irregularidade.":"Confirme o cliente usando a ordem de produção. O EAN, sozinho, não identifica o destinatário."):owners.length===1?"EAN-13 associado a "+ownerNames[0]+".":"Código não cadastrado ou ainda não identificado.";
 const photoValue=(label,value)=>!value?"":'<div><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong></div>';
 const evidence=box?
  photoValue("Origem",state.referenceProducer?.name||f.produtor)+
  photoValue("Comercialização",state.referenceMerchant?.name||f.comercializado)+
  photoValue("Documentos identificados",[
   f.cnpj?"CNPJ de origem":"",f.cnpjComercial?"CNPJ comercial":"",
   f.ggn?"GGN de origem":"",f.ggnComercial?"GGN comercial":"",
   f.gln?"GLN de origem":"",f.glnComercial?"GLN comercial":""].filter(Boolean).join(" · ")):
  unit?
  '<div class="vl2-reading-barcode"><small>Código de barras · EAN-13</small><strong>'+esc(code)+'</strong><p>'+esc(codeContext)+'</p><p>'+esc(state.barcodeBars&&state.barcodePrinted?(state.barcodeBars===state.barcodePrinted?"Barras e número impresso conferem.":"Divergência entre barras e número impresso."):"Comparação entre barras e número impresso pendente.")+'</p></div>':
  '<div class="vl2-reading-barcode"><small>Identificadores</small><strong>Aguardando identificação do modelo</strong></div>';
 const pair=state.pairedEvidence;
 const pairView=pair?.detected?
 '<section class="vl2-pair-section"><div class="vl2-reading-head"><div><strong>Caixa e cumbuca · mesma fotografia</strong><small>Leituras individuais confrontadas com a ordem e o cadastro.</small></div></div>'+
 '<div class="vl2-pair-grid"><article><small>ETIQUETA DA CAIXA</small><strong>'+esc(pair.box.model||"Modelo ainda não lido")+'</strong><p>'+esc(pair.box.trace||"Rastreabilidade pendente")+'</p><p>'+esc(pair.box.klass||"Classe pendente")+' · '+esc(nameOf(varieties,pair.box.variety))+'</p></article>'+
 '<article><small>ETIQUETA DA CUMBUCA</small><strong>EAN '+esc(pair.unit.ean||"pendente")+'</strong><p>'+esc(pair.unit.trace||"Rastreabilidade pendente")+'</p><p>'+esc(pair.unit.date||"Data pendente")+' · '+esc(nameOf(varieties,pair.unit.variety))+'</p></article></div></section>':
 state.pairRequested?'<section class="vl2-pair-section vl2-pair-warning"><strong>Não foi possível comparar as duas etiquetas</strong><p>O modelo e as informações continuam pendentes. Use imagem mais nítida ou amplie a região.</p></section>':"";
 const reading='<details class="vl2-photo-reading vl2-reading-disclosure"><summary class="vl2-reading-head"><div><strong>Dados lidos na fotografia</strong><small>'+(state.aiUsed?'IA visual local + leitura convencional':state.aiError?'Leitura convencional · IA local indisponível':'Leitura convencional')+'</small></div></summary><div class="vl2-reading-facts">'+
  photoValue("Modelo",kind?name:"Não identificado")+photoValue(state.detected?.varietySource==="Código de barras cadastrado"?"Variedade sugerida pelo catálogo":"Variedade / produto",initial)+
  photoValue("Rastreabilidade na fotografia",f.rastreio||"Não lida")+
  photoValue("Área / válvula",state.detected?.track?.areaValve)+
  photoValue("Data codificada",state.detected?.track?state.detected.track.day+"/"+state.detected.track.month+"/20"+state.detected.track.year:"")+
  photoValue("Método de pesagem",({C:"Contentor",5:"Caixa de 5 kg",8:"Caixa de 8 kg"})[state.detected?.track?.method])+
  photoValue("Sigla da variedade",state.detected?.track?.variety)+
  photoValue("Data impressa na etiqueta",state.detected?.printedDate)+evidence+
  '</div></details>';
 const errors=report.checks.filter(x=>x.status==="error");
 const pendings=report.checks.filter(x=>x.status==="pending");
 const checkDone=report.ready&&report.status==="aprovado";
 const head=errors.length?"Divergências identificadas":checkDone?"Parâmetros conferidos":pendings.length?"Conferência com pendências":"Aguardando referência da produção";
 const line=errors.length?errors.length+" divergência(s) entre a etiqueta e as referências disponíveis.":
  checkDone?"Os parâmetros conferidos coincidem com as referências cadastradas.":
  pendings.length?pendings.length+" item(ns) ainda precisam ser comprovados.":"Confirme a referência da produção para concluir.";
 const concise='<section class="vl2-quick-alerts vl2-concise-result vl2-summary-'+(errors.length?"error":checkDone?"ok":"pending")+'" role="status"><div class="vl2-concise-head"><small>CONFERÊNCIA DA ETIQUETA</small><strong>'+esc(head)+'</strong><p>'+esc(line)+'</p></div>'+
  (errors.length?'<div class="vl2-quick-items">'+errors.slice(0,6).map(x=>'<div><b>'+esc(x.title)+'</b><p>'+esc(x.detail)+'</p></div>').join("")+'</div>':"")+
  (pendings.length?'<div class="vl2-pending-short"><small>A confirmar</small><p>'+esc(pendings.slice(0,6).map(x=>x.title).join(" · "))+'</p></div>':"")+
  '<small>'+(report.ready?"Consulte as verificações completas abaixo.":"A análise é preliminar até confirmar os dados da ordem de produção.")+'</small></section>';
 const reference='<section id="vl5-order" class="vl5-order" hidden><div class="vl5-inspect-head"><b>Identificação da etiqueta</b><button type="button" data-vl5-order aria-label="Fechar">×</button></div>'+
 (!state.clientConfirmed&&(unit||state.pairedEvidence?.detected||catalog.some(x=>x.barcode===f.barcode))?'<label>Cliente<select data-vl5-ref="client">'+opts(sortedClients,state.identity.client,"Selecione o cliente")+'</select></label>':state.clientConfirmed?'<small>Cliente: '+esc(nameOf(clients,state.identity.client))+'</small>':'')+
 (!state.documental?'<label>Rastreabilidade da ordem<input data-vl2-trace="raw" value="'+esc(state.expected.raw||"")+'" placeholder="Código da ordem" autocomplete="off" spellcheck="false"></label>':"")+
 (box&&!state.documental&&!classFromCatalog()?'<label>Classe da ordem<select data-vl5-ref="klass">'+opts(classes.map(x=>[x,x]),state.expected.klass,"Selecione na ordem")+'</select></label>':"")+
 ((!kind||state.detected?.kindConfidence==="low"&&!state.kindConfirmed)?'<label>Modelo<select data-vl5-ref="kind">'+opts(kinds,kind,"Selecione o modelo")+'</select></label>':"")+
 '<button type="button" id="vl5-check-order" class="vl2-evaluate">Conferir</button></section>';
 const outcome='<div class="vl5-actions">'+
 (!ctx?.canAction?.("label_save")?'<p class="vl2-hint">Consulta sem permissão para registrar.</p>':state.saved?'<button type="button" class="vl2-save" disabled>✓ Conferência registrada</button>':report.status==="aprovado"?'<button type="button" class="vl2-save" id="vl2-save">✓ Aprovar e registrar</button>':'<button type="button" class="vl2-save" disabled>✓ Aprovar e registrar</button>')+
 (ctx?.canAction?.("label_save")&&report.status!=="aprovado"&&!state.sampleSaved?'<button type="button" id="vl2-save-sample" class="vl5-secondary">Registrar sem aprovação</button>':state.sampleSaved?'<small>Registro pendente salvo</small>':"")+
 '<button type="button" id="vl2-deep-read" class="vl5-secondary">Reler foto</button><button type="button" class="vl5-secondary" data-vl5-new>Nova etiqueta</button></div>';
 root.innerHTML='<div id="vl3-visual">'+visualLabel(report)+'</div>'+reference+pairView+outcome+'<details class="vl2-details-root vl5-audit"><summary>Auditoria completa</summary>'+reading+'<div class="vl2-details-body">'+detailsView()+correctionPanel()+'</div><button type="button" id="vl2-pair-read" class="vl5-secondary">Comparar caixa e cumbuca</button></details>';
 root.addEventListener("click",confirmVisualCandidate);
 root.querySelectorAll("[data-vl5-ref]").forEach(input=>input.addEventListener("change",e=>{
  const k=e.target.dataset.vl5Ref,v=e.target.value;
  if(k==="client"){state.identity.client=v;state.clientConfirmed=!!v;state.clientFromCatalog=false;}
  if(k==="klass")state.expected.klass=v;
  if(k==="kind"){state.identity.kind=v;state.kindConfirmed=!!v;}
  state.reviewRequested=false;state.reviewed=false;
 }));
 el("vl5-check-order")?.addEventListener("click",()=>{state.reviewRequested=false;showResult();});
 root.querySelectorAll('details[name="vl2-choice"]').forEach(d=>d.addEventListener("toggle",()=>{
  if(d.open){root.querySelectorAll('details[name="vl2-choice"]').forEach(v=>{if(v!==d)v.open=false;});d.querySelector('input[type="search"]')?.focus({preventScroll:true});}
 }));
 root.querySelectorAll("[data-vl2-close-lookup]").forEach(b=>b.addEventListener("click",()=>{b.closest("details").open=false;}));
 el("vl2-client-search")?.addEventListener("input",e=>{const q=norm(e.target.value);root.querySelectorAll("[data-vl2-client]").forEach(b=>b.hidden=!b.dataset.label.includes(q));});
 root.querySelectorAll("[data-vl2-client]").forEach(b=>b.addEventListener("click",()=>{state.identity.client=b.dataset.vl2Client;state.clientConfirmed=true;state.clientFromCatalog=false;state.reviewRequested=false;showResult();}));
 root.querySelectorAll("[data-vl2-trace-check]").forEach(btn=>btn.addEventListener("click",()=>{
  const response=btn.dataset.vl2TraceCheck;
  if(response==="yes"){
   if(!state.fields.rastreio||!parseTrace(state.fields.rastreio)||state.ocrConflicts.includes("rastreio")){
    notice("Não há leitura confiável para confirmar. Faça a correção ou outra fotografia.",true);return;
   }
   state.traceVisualCheck="yes";
  }else{
   state.traceVisualCheck="no";
  }
  state.reviewRequested=false;state.reviewed=false;showResult();
  if(response==="no")el("vl2-results")?.querySelector(".vl2-trace-correct input")?.focus({preventScroll:true});
 }));
 root.querySelectorAll("[data-vl2-trace]").forEach(inp=>{
  const update=e=>{const key=e.target.dataset.vl2Trace;let value=e.target.value;
   if(key==="area"||key==="valve")value=norm(value).replace(/[^A-Z0-9_./]/g,"").slice(0,key==="area"?20:16);
   if(key==="raw")state.expected.raw=norm(value).replace(/\s/g,"").slice(0,70);
    else{state.expected.raw="";state.expected[key]=value;}
   if(state.reviewRequested){
    state.reviewRequested=false;state.reviewed=false;
    const outcome=el("vl2-outcome"),closeout=root.querySelector(".vl2-closeout");
    if(closeout)closeout.remove();
    if(outcome){
     outcome.innerHTML='<div class="vl2-outcome-reset"><strong>Referência alterada</strong><p>O resultado anterior não é mais válido. Execute a comparação com os novos dados.</p><button type="button" id="vl2-recheck" class="vl2-evaluate">Conferir novamente</button></div>';
     el("vl2-recheck")?.addEventListener("click",()=>{if(!diagnosticV4().ready)return;state.reviewRequested=true;showResult();});
    }
   }
   const next=diagnosticV4();state.diag=next;const view=el("vl3-visual");if(view)view.innerHTML=visualLabel(next);const save=el("vl2-save");if(save)save.disabled=true;
  };
  inp.addEventListener("input",update);inp.addEventListener("change",update);
 });
 root.querySelectorAll("[data-vl2-search-choice]").forEach(inp=>inp.addEventListener("input",e=>{
  const q=norm(e.target.value);e.target.closest(".vl2-lookup-pop").querySelectorAll("[data-pick-label]").forEach(b=>b.hidden=!b.dataset.pickLabel.includes(q));
 }));
 root.querySelectorAll("[data-vl2-option-trace]").forEach(b=>b.addEventListener("click",()=>{
  state.expected.raw="";state.expected[b.dataset.vl2OptionTrace]=b.dataset.pickValue;state.reviewRequested=false;showResult();
 }));
 root.querySelectorAll("[data-vl2-option-identity]").forEach(b=>b.addEventListener("click",()=>{
  state.identity[b.dataset.vl2OptionIdentity]=b.dataset.pickValue;if(b.dataset.vl2OptionIdentity==="kind")state.kindConfirmed=true;state.reviewRequested=false;showResult();
 }));
 root.querySelectorAll("[data-vl2-field]").forEach(inp=>inp.addEventListener("change",e=>{
  state.fields[e.target.dataset.vl2Field]=e.target.value.trim();state.sources[e.target.dataset.vl2Field]="Corrigido manualmente";state.reviewRequested=false;showResult();
 }));
 el("vl2-confirm-kind")?.addEventListener("click",()=>{state.kindConfirmed=true;showResult();});
 el("vl2-retry-read")?.addEventListener("click",()=>{if(!state.photo||state.processing)return;state.processing=true;readPhoto().finally(()=>{state.processing=false;});});
 el("vl2-deep-read")?.addEventListener("click",()=>{if(!state.photo||state.processing)return;state.processing=true;readPhoto(true).finally(()=>{state.processing=false;});});
 el("vl2-pair-read")?.addEventListener("click",()=>{if(!state.photo||state.processing)return;state.pairRequested=true;state.processing=true;readPhoto(true).finally(()=>{state.processing=false;});});
 el("vl2-evaluate")?.addEventListener("click",()=>{if(!diagnosticV4().ready)return;state.reviewRequested=true;showResult();el("vl2-outcome")?.scrollIntoView({behavior:"smooth",block:"start"});});
 el("vl2-verified")?.addEventListener("change",e=>{state.reviewed=e.target.checked;const btn=el("vl2-save");if(btn)btn.disabled=!state.reviewed||state.saved;});
 el("vl2-notes")?.addEventListener("input",e=>state.notes=e.target.value);
 el("vl2-save")?.addEventListener("click",()=>{if(diagnosticV4().status!=="aprovado")return;state.reviewRequested=true;state.reviewed=true;saveReview();});
 el("vl2-save-sample")?.addEventListener("click",saveSample);
}
function renderHistoryRows(rows,archive=false){
 return rows.map(x=>{
  const legacy=Number(x.fields?.verification?.workflowVersion||0)<5;
  const status=x.fields?.sampleRecord?"Amostra pendente":x.review_status==="atencao"?"Divergência":x.review_status==="conferido"?(legacy?"Registro anterior":x.fields?.verification?.scope==="documental"?"Aprovado documental":"Aprovado"):"Pendente";
  return '<div class="vl2-history-line"><button class="vl2-history-entry" type="button" data-history-id="'+esc(x.id)+'">'+
   '<span class="vl2-history-dot vl2-history-'+esc(x.review_status)+'"></span>'+
   '<span class="vl2-history-main"><strong>'+esc(nameOf(clients,x.client))+'</strong><small>'+esc(nameOf(kinds,x.label_kind))+' · '+esc(nameOf(varieties,x.variety))+'</small><small>Responsável: '+esc(x.reviewer_name||"Não identificado")+'</small></span>'+
   '<span class="vl2-history-meta"><b>'+status+'</b><small>'+esc(ctx.stamp(x.created_at))+'</small></span><span class="vl2-history-arrow">›</span></button>'+
   ((ctx?.canAction?.("label_archive")||ctx?.isMaster?.())?'<div class="vl2-history-actions">'+(ctx?.canAction?.("label_archive")?'<button type="button" class="vl2-history-action" data-history-action="'+(archive?"restore":"hide")+'" data-history-target="'+esc(x.id)+'">'+(archive?"Restaurar":"Ocultar")+'</button>':"")+(ctx?.isMaster?.()?'<button type="button" class="vl2-history-action vl2-history-delete" data-history-action="delete" data-history-target="'+esc(x.id)+'">Excluir</button>':"")+'</div>':"")+
   '</div>';
 }).join("");
}
function askDeleteReview(id){
 if(!ctx?.isMaster?.())return;
 const host=el("vl2-dialog-host");if(!host)return;
 host.innerHTML='<div class="vl2-overlay" role="dialog" aria-modal="true" aria-label="Excluir definitivamente"><div class="vl2-dialog vl2-delete-confirm"><header><div><small>ADMINISTRADOR</small><h3>Excluir definitivamente?</h3></div><button type="button" id="vl2-delete-close" aria-label="Fechar">×</button></header>'+
  '<p>Esta ação remove definitivamente a conferência, sua fotografia e qualquer padrão aprendido exclusivamente a partir dela. O identificador e a ação permanecem no registro de auditoria. Não poderá ser desfeita.</p>'+
  '<label>Digite <strong>EXCLUIR</strong> para confirmar<input id="vl2-delete-phrase" type="text" autocomplete="off" placeholder="EXCLUIR"></label>'+
  '<div class="vl2-delete-buttons"><button type="button" id="vl2-delete-cancel">Cancelar</button><button type="button" id="vl2-delete-final" disabled>Excluir definitivamente</button></div></div></div>';
 const close=()=>host.replaceChildren();
 el("vl2-delete-close")?.addEventListener("click",close);el("vl2-delete-cancel")?.addEventListener("click",close);
 host.querySelector(".vl2-overlay")?.addEventListener("click",e=>{if(e.target===e.currentTarget)close();});
 const input=el("vl2-delete-phrase"),button=el("vl2-delete-final");
 input?.addEventListener("input",()=>{button.disabled=input.value.trim()!=="EXCLUIR";});
 button?.addEventListener("click",async()=>{
  if(!ctx?.isMaster?.()||input.value.trim()!=="EXCLUIR")return;
  button.disabled=true;button.textContent="Excluindo…";
  try{
   const result=await ctx.api("delete",{id,confirmation:"EXCLUIR"});
   close();await fetchHistory();if(el("vl2-archive")?.open)await fetchArchived();
   notice(result.message||"Registro excluído definitivamente.");
  }catch(e){button.disabled=false;button.textContent="Excluir definitivamente";
   const error=document.createElement("p");error.className="vl2-delete-error";error.textContent=e.message||"Falha ao excluir.";host.querySelector(".vl2-dialog")?.appendChild(error);
  }
 });
 input?.focus();
}
function bindHistoryActions(pane){
 pane.querySelectorAll("[data-history-id]").forEach(b=>b.addEventListener("click",()=>openHistory(b.dataset.historyId)));
 pane.querySelectorAll("[data-history-action]").forEach(b=>b.addEventListener("click",async()=>{
  const action=b.dataset.historyAction,id=b.dataset.historyTarget;
  if(action==="delete"){if(ctx?.isMaster?.())askDeleteReview(id);return;}
  if(!ctx?.canAction?.("label_archive"))return;
  const question=action==="hide"?"Ocultar esta conferência da lista? A fotografia e os dados serão preservados para auditoria e poderão ser restaurados.":"Restaurar esta conferência ao histórico?";
  if(!window.confirm(question))return;
  b.disabled=true;
  try{await ctx.api(action,{id});await fetchHistory();if(el("vl2-archive")?.open)await fetchArchived();}
  catch(e){notice(e.message||"Não foi possível alterar o histórico.",true);b.disabled=false;}
 }));
}
async function fetchHistory(){
 if(!ctx?.canAccess?.())return;
 const pane=el("vl2-history");if(!pane)return;
 try{
  const adapter=ctx,data=await adapter.api("history");if(ctx!==adapter||!adapter.canAccess())return;state.history=Array.isArray(data.rows)?data.rows:[];
  if(!el("vl2-history"))return;
  pane.innerHTML=(data.offline?'<p class="vl2-hint">Cópia local da última sincronização.</p>':"")+(state.history.length?renderHistoryRows(state.history.slice(0,30)):'<p class="vl2-hint">Nenhuma conferência registrada.</p>');
  bindHistoryActions(pane);
 }catch{pane.textContent="Não foi possível carregar o histórico.";}
}
async function fetchArchived(){
 if(!ctx?.canAction?.("label_archive"))return;
 const pane=el("vl2-archived-list");if(!pane)return;
 try{const response=await ctx.api("archived");const rows=Array.isArray(response.rows)?response.rows:[];
  pane.innerHTML=rows.length?renderHistoryRows(rows,true):'<p class="vl2-hint">Nenhum registro ocultado.</p>';bindHistoryActions(pane);}
 catch(e){pane.textContent=e.message||"Não foi possível carregar os registros ocultados.";}
}
async function openHistory(id){
 if(!ctx?.canAccess?.()||!/^[0-9a-f-]{36}$/i.test(id))return;
 const host=el("vl2-dialog-host");if(!host)return;
 host.innerHTML='<div class="vl2-overlay" role="dialog" aria-modal="true" aria-label="Diagnóstico registrado"><div class="vl2-dialog"><header><strong>Carregando diagnóstico…</strong><button id="vl2-close-detail" type="button" aria-label="Fechar">×</button></header></div></div>';
 const close=()=>{host.replaceChildren();};
 host.querySelector("#vl2-close-detail")?.addEventListener("click",close);
 host.querySelector(".vl2-overlay")?.addEventListener("click",e=>{if(e.target.classList.contains("vl2-overlay"))close();});
 try{
  const response=await ctx.api("detail",{id}),record=response.review;
  if(!record||!ctx?.canAccess?.()||!host.querySelector(".vl2-overlay"))return;
  let image="";
  if(record.photo_path){
   try{const signed=await ctx.api("photo_url",{id});if(signed.url&&signed.url.startsWith("https://"))image='<img class="vl2-detail-photo" src="'+esc(signed.url)+'" alt="Fotografia original desta conferência">';}
   catch{image='<p class="vl2-hint">Foto temporariamente indisponível.</p>';}
  }
  const f=record.fields||{},saved=f.diagnostic||{},checks=Array.isArray(saved.checks)?saved.checks:[];
  const status=saved.status|| (record.review_status==="conferido"?"aprovado":record.review_status==="atencao"?"reprovado":"pendente");
  const names={aprovado:record.review_status==="conferido"?(f.verification?.scope==="documental"?"Aprovado documental · sem comparação da ordem":"Aprovado na conferência"):"Leitura sem divergências · inspeção pendente",reprovado:"Reprovado / divergência",pendente:"Pendente de confirmação"};
  const summaries=saved.summary||"Registro histórico. Consulte os itens encontrados e o texto reconhecido.";
  const items=checks.length?checks.map(x=>'<div class="vl2-check-item vl2-check-'+esc(x.status||"pending")+'"><span aria-hidden="true">'+(x.status==="ok"?"✓":x.status==="error"?"!":"?")+'</span><div><strong>'+esc(x.title)+'</strong><p>'+esc(x.detail)+'</p>'+(x.reference?'<small>'+esc(x.reference)+'</small>':"")+'</div></div>').join(""):Array.isArray(record.checklist)?record.checklist.map(x=>'<div class="vl2-check-item vl2-check-'+(x[0]==="atencao"?"error":"pending")+'"><span aria-hidden="true">?</span><div><strong>'+esc(x[1])+'</strong><p>'+esc(x[2])+'</p></div></div>').join(""):"";
  const vals=[["Cliente",nameOf(clients,record.client)],["Tipo de etiqueta",nameOf(kinds,record.label_kind)],["Variedade",nameOf(varieties,record.variety)],["Classificação",record.label_class],["Rastreabilidade lida",f.rastreio],["Rastreabilidade de referência",f.expectedRastreio],["GGN",f.ggn],["CNPJ do produtor",f.cnpj],["CNPJ comercial",f.cnpjComercial],["GGN comercial",f.ggnComercial],["GLN do produtor",f.gln],["GLN do comercializador",f.glnComercial],["EAN nas barras",f.barcodeBarras],["EAN impresso",f.barcodeImpresso],["Produtor",f.producerReference||f.produtor],["Comercializado por",f.merchantReference||f.comercializado],["Lote",f.lote],["Data",f.data],["Peso",f.peso],["Código de barras",f.barcode]];
  host.innerHTML='<div class="vl2-overlay" role="dialog" aria-modal="true" aria-label="Diagnóstico registrado"><div class="vl2-dialog"><header><div><small>CONFERÊNCIA REGISTRADA · '+esc(ctx.stamp(record.created_at))+'</small><h3>Diagnóstico da etiqueta</h3></div><button id="vl2-close-detail" type="button" aria-label="Fechar">×</button></header>'+
   '<div class="vl2-detail-status vl2-status-'+esc(status)+'"><strong>'+esc(names[status]||"Registro de conferência")+'</strong><p>'+esc(summaries)+'</p><small>Responsável: '+esc(record.reviewer_name||"Não identificado")+'</small></div>'+
   (image||"")+'<div class="vl2-detail-facts">'+vals.filter(x=>x[1]).map(x=>'<div><small>'+esc(x[0])+'</small><strong>'+esc(x[1])+'</strong></div>').join("")+'</div>'+
   '<h4>Itens da conferência</h4><div class="vl2-check-list">'+(items||'<p class="vl2-hint">O relatório antigo não contém diagnóstico detalhado.</p>')+'</div>'+
   (record.notes?'<div class="vl2-detail-note"><strong>Observação registrada</strong><p>'+esc(record.notes)+'</p></div>':"")+
   '<footer>Fonte: '+esc(record.rule_version||"Referência não registrada")+' · Registro preservado no histórico.</footer></div></div>';
  host.querySelector("#vl2-close-detail")?.addEventListener("click",close);
  host.querySelector(".vl2-overlay")?.addEventListener("click",e=>{if(e.target.classList.contains("vl2-overlay"))close();});
  host.querySelector("#vl2-close-detail")?.focus();
 }catch(e){
  if(host.querySelector(".vl2-dialog"))host.querySelector(".vl2-dialog").innerHTML='<header><strong>Não foi possível abrir o diagnóstico.</strong><button id="vl2-close-detail" type="button">Fechar</button></header><p class="vl2-hint">'+esc(e.message||"Tente novamente.")+'</p>';
  host.querySelector("#vl2-close-detail")?.addEventListener("click",close);
 }
}
// Perfil observacional de novos layouts e cores, sem transformar uma amostra em regra de conformidade.
async function collectVisualEvidence(file,ocr){
 const base={version:1,source:"amostra_fotografica_sem_validacao_de_cor",lines:String(ocr||"").split(/\r?\n/).filter(v=>v.trim()).length};
 if(!file)return base;
 let bmp=null;
 try{
  bmp=await createImageBitmap(file);
  const width=Math.max(1,Math.min(160,bmp.width));
  const canvas=document.createElement("canvas");canvas.width=width;canvas.height=Math.max(1,Math.min(320,Math.round(width*bmp.height/bmp.width)));
  const context=canvas.getContext("2d",{willReadFrequently:true});context.drawImage(bmp,0,0,canvas.width,canvas.height);
  const pixel=context.getImageData(0,0,canvas.width,canvas.height).data;
  const palette={vermelho:0,laranja:0,amarelo:0,verde:0,azul:0,roxo:0};let chromatic=0;
  for(let i=0;i<pixel.length;i+=24){
   const r=pixel[i]/255,g=pixel[i+1]/255,b=pixel[i+2]/255,hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo;
   if(hi<.2||hi>.97||d/Math.max(hi,.01)<.24)continue;
   let hue=hi===r?((g-b)/d)%6:hi===g?(b-r)/d+2:(r-g)/d+4;hue=(hue*60+360)%360;chromatic++;
   const group=hue<18||hue>=345?"vermelho":hue<48?"laranja":hue<75?"amarelo":hue<170?"verde":hue<260?"azul":"roxo";
   palette[group]++;
  }
  const dominant=Object.entries(palette).sort((a,b)=>b[1]-a[1])[0];
  return {...base,aspect:Math.round(100*bmp.width/bmp.height)/100,colorSamples:chromatic,
    colorCounts:palette,dominantTone:chromatic>=30&&dominant[1]/chromatic>=.45?dominant[0]:"inconclusivo"};
 }catch{return base;}finally{bmp?.close?.();}
}
// Fotos desconhecidas viram amostras pendentes, sem criar modelos de aprovação.
async function saveSample(){
 if(!ctx?.canAccess?.()||!ctx?.canAction?.("label_save")||!state.photo||state.sampleSaved||state.sampleSaving)return;
 state.sampleSaving=true;
 const btn=el("vl2-save-sample");if(btn)btn.disabled=true;
 try{
  const visualEvidence=await collectVisualEvidence(state.photo,state.text);
  const findings=state.scanCompleted?diagnosticV4().checks.filter(x=>x.status!=="ok").slice(0,12):[];
  const payload={
   client:state.clientConfirmed?state.identity.client:"",
   variety:state.identity.variety||"",label_kind:state.identity.kind||"",
   label_class:state.identity.klass||"",packaging:state.identity.kind?nameOf(kinds,state.identity.kind):"",
   review_status:"pendente",detected_text:state.text.slice(0,12000),
   fields:{...state.fields,barcodeBarras:state.barcodeBars,barcodeImpresso:state.barcodePrinted,
    visualEvidence,ocrAnalysis:{passes:state.ocrPasses,conflicts:state.ocrConflicts,visualAI:state.aiUsed===true,visualModel:state.aiUsed?"Florence-2-base-ft":null,visualText:state.aiUsed?state.aiText.slice(0,4000):null},sampleRecord:true,sources:state.sources},
   checklist:findings.map(x=>["pendente",x.title,x.detail]),
   notes:"Amostra fotográfica para estudo de modelos; conferência não aprovada."
  };
  const form=new FormData();form.append("action","sample");form.append("payload",JSON.stringify(payload));form.append("photo",state.photo,state.photo.name);
  const result=await ctx.api("save",form);
  if(!result?.sample_saved)throw Error("O servidor não confirmou o cadastro da amostra.");
  state.sampleSaved=true;showResult();await fetchHistory();
  notice("Amostra preservada no histórico para estudo, sem criar regra de aprovação.");
 }catch(e){notice(e?.message||"Não foi possível registrar a amostra.",true);if(btn?.isConnected)btn.disabled=false;}
 finally{state.sampleSaving=false;}
}
async function saveReview(){
 if(!ctx?.canAccess?.()||!ctx?.canAction?.("label_save")||state.saved||state.saving)return;
 const report=diagnosticV4();
 if(!state.reviewRequested||report.status!=="aprovado"||!report.referenceComplete||!state.reviewed){
  notice("Somente etiquetas aprovadas na conferência e confirmadas pelo responsável podem ser salvas.",true);return;
 }
 if(state.sources.barcode==="Corrigido manualmente"){notice("O EAN precisa ser reconhecido na fotografia para aprovação.",true);return;}
 const btn=el("vl2-save");if(btn)btn.disabled=true;state.saving=true;
 try{
 const visualEvidence=await collectVisualEvidence(state.photo,state.text);
 const fields={...state.fields,pairEvidence:state.pairedEvidence?.detected?state.pairedEvidence:null,codeEvidence:state.codeEvidence,ocrAnalysis:{passes:state.ocrPasses,conflicts:state.ocrConflicts,visualAI:state.aiUsed===true,visualModel:state.aiUsed?"Florence-2-base-ft":null,visualText:state.aiUsed?state.aiText.slice(0,4000):null},barcodeBarras:state.barcodeBars,barcodeImpresso:state.barcodePrinted,expectedRastreio:expectedCode(),expectedClass:effectiveClass(),classificationSource:classFromCatalog()?"catalogo_documentado":"ordem_informada",methodSource:modelMethod()&&!state.expected.method?"dois_codigos_conferidos":"ordem_informada",visualEvidence,clientConfirmed:state.clientConfirmed,clientSource:state.clientFromCatalog?"catalogo_ean_unico_confirmado_no_encerramento":"ordem_informada",
  sources:state.sources,barcodeMatched:catalog.some(x=>x.client===state.identity.client&&x.barcode===state.fields.barcode),
  producerReference:state.referenceProducer?.name||"",merchantReference:state.referenceMerchant?.name||"",
  diagnostic:{status:"aprovado",summary:report.summary,checks:report.checks,workflowVersion:5},
  verification:{workflowVersion:5,validated:true,referenceComplete:true,barcodeOrigin:"photo",reviewedByHuman:true}};
 if(state.documental){fields.diagnostic.workflowVersion=6;fields.verification={...fields.verification,workflowVersion:6,scope:"documental",traceHumanConfirmed:state.traceVisualCheck==="yes",orderCompared:!!expectedCode()};fields.classificationSource=classFromCatalog()?"catalogo_documentado":state.classVisual?"confirmacao_visual":"classe_impressa";}
 const payload={client:state.identity.client,variety:state.identity.variety||state.detected?.identity?.variety||expectedVariety(),
  label_kind:state.identity.kind,label_class:state.identity.klass||"",
  packaging:nameOf(kinds,state.identity.kind),review_status:"conferido",
  detected_text:state.text.slice(0,12000),fields,
  checklist:report.checks.filter(x=>x.status!=="ok").map(x=>[x.status==="error"?"atencao":"pendente",x.title,x.detail]),
  notes:state.documental?"Conferência documental; ordem de produção não comparada. "+(state.notes||""):state.notes||""};
 const form=new FormData();form.append("action","save");form.append("payload",JSON.stringify(payload));form.append("photo",state.photo,state.photo.name);
  notice("Registrando o diagnóstico aprovado e sua fotografia…");
  const outcome=await ctx.api("save",form);state.saved=true;showResult();await fetchHistory();
  notice(outcome.pattern_learned?"Conferência aprovada e salva. Referência adicionada ao catálogo.":"Conferência aprovada e salva no histórico.");
 }catch(e){notice(e?.message||"Não foi possível salvar o diagnóstico.",true);if(btn?.isConnected)btn.disabled=false;}
 finally{state.saving=false;}
}
function setCropShape(active){
 for(const name of ["vl2-square","vl2-rectangle","vl2-portrait"])el(name)?.classList.toggle("active",name===active);
}
function adjustCrop(delta){
 state.crop.scale=Math.max(.35,Math.min(.98,state.crop.scale+delta));
 if(el("vl2-zoom"))el("vl2-zoom").value=Math.round(state.crop.scale*100);
 drawCrop();
}
function bindFrame(){
 const frame=el("vl2-frame"),stage=el("vl2-stage");if(!frame||!stage)return;
 const active=new Map();let gesture=null;
 function clamp(value,lo,hi){return Math.max(lo,Math.min(hi,value));}
 function spacing(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
 function center(a,b){return {x:(a.x+b.x)/2,y:(a.y+b.y)/2};}
 frame.addEventListener("pointerdown",e=>{
  if(!["camera","crop"].includes(state.mode))return;
  const p={x:e.clientX,y:e.clientY};active.set(e.pointerId,p);
  try{frame.setPointerCapture(e.pointerId);}catch{}
  if(active.size>=2){
   const two=[...active.values()];gesture={kind:"pinch",startDistance:Math.max(20,spacing(two[0],two[1])),startScale:state.crop.scale,startCenter:center(two[0],two[1]),startCx:state.crop.cx,startCy:state.crop.cy};
  }else{
   gesture={kind:e.target.closest(".vl2-resize-grip")?"resize":"move",x:e.clientX,y:e.clientY,cx:state.crop.cx,cy:state.crop.cy,scale:state.crop.scale,ratio:state.crop.ratio,rect:frameBounds()};
  }
  e.preventDefault();
 });
 frame.addEventListener("pointermove",e=>{
  if(!active.has(e.pointerId)||!gesture)return;
  active.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(active.size>=2&&gesture.kind==="pinch"){
   const points=[...active.values()],dist=spacing(points[0],points[1]),mid=center(points[0],points[1]);
   state.crop.scale=clamp(gesture.startScale*dist/gesture.startDistance,.35,.98);
   state.crop.cx=clamp(gesture.startCx+(mid.x-gesture.startCenter.x)/stage.clientWidth,0,1);
   state.crop.cy=clamp(gesture.startCy+(mid.y-gesture.startCenter.y)/stage.clientHeight,0,1);
  }else if(active.size===1){
   const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
   if(gesture.kind==="resize"){
    const width=clamp(gesture.rect.w+dx,stage.clientWidth*.25,stage.clientWidth*.98);
    const height=clamp(gesture.rect.h+dy,stage.clientHeight*.25,stage.clientHeight*.98);
    state.crop.ratio=clamp(width/height,.45,3.25);
    state.crop.scale=clamp(Math.max(width/stage.clientWidth,height/stage.clientHeight),.35,.98);
    state.crop.cx=clamp(gesture.cx+dx/(2*stage.clientWidth),0,1);
    state.crop.cy=clamp(gesture.cy+dy/(2*stage.clientHeight),0,1);
   }else{
    state.crop.cx=clamp(gesture.cx+dx/stage.clientWidth,0,1);
    state.crop.cy=clamp(gesture.cy+dy/stage.clientHeight,0,1);
   }
  }
  if(el("vl2-zoom"))el("vl2-zoom").value=Math.round(state.crop.scale*100);
  drawCrop();e.preventDefault();
 });
 function finish(e){
  active.delete(e.pointerId);if(!active.size)gesture=null;
  else{const remain=[...active.values()][0];gesture={kind:"move",x:remain.x,y:remain.y,cx:state.crop.cx,cy:state.crop.cy};}
 }
 frame.addEventListener("pointerup",finish);
 frame.addEventListener("pointercancel",finish);
 frame.addEventListener("lostpointercapture",finish);
 window.removeEventListener("resize",drawCrop);
 window.addEventListener("resize",drawCrop,{passive:true});
}
function mount(adapter){
 ctx=adapter;if(!ctx?.canAccess?.())return;
 catalog.splice(staticCatalogCount);state.history=[];state.entities=[];state.notebookReferences=[];state.catalogLoaded=false;state.refsLoaded=false;
 releasePhoto();resetScan();state.documental=true;
 const p=el("panel");if(!p)return;
 p.innerHTML='<section class="vl2" aria-label="Conferência de etiquetas">'+
  '<header class="vl2-header"><div><span class="vl2-kicker">CONTROLE DE QUALIDADE · ETIQUETAS</span><h2>Conferência de etiquetas</h2></div><button id="vl2-back" class="vl2-back" type="button">Voltar ao painel</button></header>'+
  (ctx.isOffline?.()?'<p class="vl2-hint">Modo offline: consulta e análise local com as referências sincronizadas. Registros oficiais, fotos remotas e modelos ainda não disponíveis exigem conexão.</p>':'')+
  '<div class="vl2-grid"><details class="vl2-capture" open><summary class="vl4-capture-summary">Fotografia da etiqueta</summary>'+
  '<div class="vl2-photo" id="vl2-stage"><div class="vl2-photo-empty" id="vl2-empty"><strong>Enquadre a etiqueta</strong><small>Use a câmera traseira ou escolha uma foto salva.</small></div><video id="vl2-video" autoplay playsinline muted hidden></video><img id="vl2-image" alt="Etiqueta recortada" hidden><div id="vl2-frame" class="vl2-frame" hidden><span>DESLIZE PARA POSICIONAR</span><i class="vl2-resize-grip" aria-hidden="true"></i></div></div>'+
  '<div id="vl2-crop-tools" class="vl2-crop-tools" hidden><div><button id="vl2-square" type="button">Quadrado</button><button id="vl2-rectangle" class="active" type="button">Horizontal</button><button id="vl2-portrait" type="button">Vertical</button></div><button id="vl2-center" type="button" class="vl2-center-btn">Centralizar quadro</button><label>Tamanho<input id="vl2-zoom" type="range" min="35" max="98" value="85"></label></div>'+
  '<div class="vl2-actions"><button id="vl2-open-camera" type="button" class="vl2-snap">Fotografar etiqueta</button><input id="vl2-native-camera" type="file" accept="image/*" capture="environment" hidden aria-label="Tirar foto da etiqueta"><label class="vl2-gallery">Escolher foto<input id="vl2-gallery" type="file" accept="image/jpeg,image/png,image/webp"></label></div>'+
  '<button id="vl2-capture" type="button" class="vl2-apply" hidden>Capturar somente a área marcada</button><button id="vl2-capture-full" type="button" class="vl2-apply vl2-capture-duo" hidden>Capturar foto inteira · caixa + cumbuca</button>'+
  '<div id="vl2-gallery-tools" class="vl2-gallery-tools" hidden><button id="vl2-rotate-left" type="button">↶ Girar</button><button id="vl2-rotate-right" type="button">Girar ↷</button><button id="vl2-crop-toggle" type="button">Recortar uma etiqueta</button></div>'+
  '<button id="vl2-analyze-full" type="button" class="vl2-apply" hidden>Analisar foto inteira</button>'+
  '<button id="vl2-apply-crop" type="button" class="vl2-apply" hidden>Aplicar recorte e analisar</button>'+
  (ctx.isMaster?.()?'<label class="vl2-ai-opt" style="display:flex;align-items:center;gap:8px;padding:9px 0;font-size:13px"><input id="vl2-local-ai" type="checkbox" '+(localAIEnabled?'checked':'')+'> IA visual local</label><small class="vl2-help">Processamento no dispositivo · sem cobrança por análise.</small>':'')+
  '<div id="vl2-progress" class="vl2-progress" hidden>Reconhecendo dados…</div><div id="vl2-notice" class="vl2-notice" hidden></div>'+
  '</details>'+
  '<section class="vl2-result"><div class="vl2-section-title"><span>02</span><div><h3>Análise e validação</h3><p>Toque nos campos para conferir.</p></div></div><div id="vl5-notice" class="vl2-notice" hidden></div><div id="vl2-results"></div></section></div>'+
  '<details class="vl2-recent vl3-history"><summary>Histórico de conferências</summary><div id="vl2-history">Carregando histórico…</div>'+
  (ctx.canAction?.("label_archive")?'<details class="vl2-archive" id="vl2-archive"><summary>Registros ocultados</summary><div id="vl2-archived-list">Abra para consultar.</div></details>':"")+ '</details><div id="vl2-dialog-host"></div>'+
  '<p class="vl2-foot">Liberação física sujeita à confirmação da equipe autorizada.</p></section>';
 el("vl2-local-ai")?.addEventListener("change",e=>{
  if(state.processing){e.target.checked=localAIEnabled;return;}
  localAIEnabled=e.target.checked&&Boolean(globalThis.navigator?.gpu&&typeof Worker!=="undefined");
  if(localAIEnabled&&state.photo){state.processing=true;readPhoto().finally(()=>{state.processing=false;});}
 });
 el("vl2-back")?.addEventListener("click",()=>{state.sequence++;releasePhoto();ctx.back();});
 el("vl2-image")?.addEventListener("click",()=>{if(state.scanCompleted&&!state.cropActive)el("vl2-stage")?.classList.toggle("vl2-photo-expanded");});
 el("vl2-open-camera")?.addEventListener("click",openDeviceCamera);
 el("vl2-native-camera")?.addEventListener("change",e=>{const file=e.target.files?.[0];e.target.value="";if(file)useFile(file);});
 el("vl2-gallery")?.addEventListener("change",e=>{const file=e.target.files?.[0];e.target.value="";if(file)useFile(file);});
 el("vl2-capture")?.addEventListener("click",captureCamera);
 el("vl2-capture-full")?.addEventListener("click",captureCameraFull);
 el("vl2-apply-crop")?.addEventListener("click",finishCrop);
 el("vl2-analyze-full")?.addEventListener("click",analyzeGalleryFull);
 el("vl2-crop-toggle")?.addEventListener("click",toggleGalleryCrop);
 el("vl2-rotate-left")?.addEventListener("click",()=>rotateGallery(-90));
 el("vl2-rotate-right")?.addEventListener("click",()=>rotateGallery(90));
 el("vl2-square")?.addEventListener("click",()=>{state.crop.ratio=1;setCropShape("vl2-square");drawCrop();});
 el("vl2-rectangle")?.addEventListener("click",()=>{state.crop.ratio=1.5;setCropShape("vl2-rectangle");drawCrop();});
 el("vl2-portrait")?.addEventListener("click",()=>{state.crop.ratio=.68;setCropShape("vl2-portrait");drawCrop();});
 el("vl2-center")?.addEventListener("click",()=>{state.crop.cx=.5;state.crop.cy=.5;drawCrop();});
 el("vl2-zoom")?.addEventListener("input",e=>{state.crop.scale=Number(e.target.value)/100;drawCrop();});
 el("vl2-archive")?.addEventListener("toggle",e=>{if(e.target.open)fetchArchived();});
 bindFrame();showResult();loadPatterns();loadEntities();loadNotebookReferences();fetchHistory();
 Promise.resolve().then(async()=>{if(!ctx?.canAccess?.())return;await ensureOCR();await getOCRWorker();}).catch(()=>{});
}
window.VITRA_LABEL_SMART={mount,catalogCount:catalog.length,reference:"DOC.CQ.056"};
})();