<?php

// Adressen die ergens anders heen moeten: een andere schrijfwijze, of een gemeente die is opgegaan in een
// andere. Met de hand. Verdwijnt er een adres uit catalogus.php, dan hoort het hier: mensen hebben het
// gedeeld en geprint. Alleen de naam van een wijk (/middelland) regelt places/lib.php zelf.
return [
    's-gravenhage' => 'den-haag',
    's-hertogenbosch' => 'den-bosch',
    'denhaag' => 'den-haag',
    'denbosch' => 'den-bosch',
    'nuenen-gerwen-en-nederwetten' => 'nuenen',
    // Wijdemeren hoort sinds 1 januari 2027 bij Hilversum.
    'wijdemeren' => 'hilversum',
    // Twee gemeenten heten Bergen.
    'bergen-noord-holland' => 'bergen-nh',
    'bergen-l' => 'bergen-limburg',
];
