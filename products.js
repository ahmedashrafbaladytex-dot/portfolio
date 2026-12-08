// كتالوج منتجات بلدي تكس
// لإضافة منتج: انسخ أي بلوك { ... } وعدّل بياناته.
// الصورة: حط ملف الصورة في فولدر images/ بنفس الاسم اللي في image (لو مش موجودة بتظهر صورة بديلة).
// category لازم تكون واحدة من: bedding / kids / towels
window.PRODUCTS = [
  {
    code: 'Modern 5079',
    name: 'ملاية قطن Modern',
    brand: 'Modern',
    category: 'bedding',
    image: 'images/modern-5079.jpg',
    description: 'موديل بيشدك من أول نظرة، بألوان هادية.',
    set: ['1 ملاية', '2 خدادية', '1 مخدة'],
    material: 'قطن'
  },
  {
    code: 'COT-LINE 7029',
    name: 'Dreamy Butterfly',
    brand: 'Cot-Line',
    category: 'bedding',
    image: 'images/cot-line-7029.jpg',
    description: 'طقم سرير كبير بتصميم الفراشات الرقيق، يجمع بين النعومة والشياكة.',
    set: ['1 ملاية', '2 خدادية', '1 مخدة']
  },
  {
    code: 'Lava 24',
    name: 'كوفرتة أطفال Lava',
    brand: 'Lava',
    category: 'kids',
    image: 'images/lava-24.jpg',
    description: 'ألوان هادية ورسومات ورود رقيقة، بتصميم مبهج لأوضة طفلك.',
    set: ['2 كوفرتة 220×240 سم', '2 ملاية 220×255 سم', '2 خدادية 60×80 سم', '2 مخدة 45×120 سم']
  },
  {
    code: 'Lava 801',
    name: 'طقم أطفال Lava',
    brand: 'Lava',
    category: 'kids',
    image: 'images/lava-801.jpg',
    description: 'تصميم رقيق وهادي بنقوش الورد، يضيف لمسة رقة وبهجة لأوضة طفلك.',
    set: ['2 ملاية 220×255 سم', '2 خدادية 60×80 سم', '2 مخدة 45×120 سم'],
    material: 'Poplin Cotton'
  },
  {
    code: 'Episson S2065',
    name: 'طقم فوط Classic',
    brand: 'Episson',
    category: 'towels',
    image: 'images/episson-s2065.jpg',
    description: 'طقم فوط بتصميم كلاسيك وألوان هادية، لمسة راقية لتفاصيل بيتك.',
    set: ['4 فوط 60×120 سم'],
    material: 'قطن'
  },
  {
    code: 'Episson H123',
    name: 'بشكير Elegant Details',
    brand: 'Episson',
    category: 'towels',
    image: 'images/episson-h123.jpg',
    description: 'بشكير بتصميم كلاسيكي مميز وتفاصيل راقية.',
    set: ['1 بشكير 100×170 سم']
  }
];
