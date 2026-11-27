// Datos editables. Mantén la estructura entre llaves y comas igual que un archivo JSON.
window.LSEC = window.LSEC || {};
LSEC.datos = LSEC.datos || {};
LSEC.datos.animaciones = {
  "version": 1,
  "aviso": "Todas las animaciones de esta versión son de prueba. Ninguna es una seña de la LSEC hasta que una persona que conozca la lengua la valide.",
  "animaciones": [
    {
      "id": "demo_brazo_y_mano",
      "nombre": "Prueba: levantar el brazo, cerrar y abrir la mano",
      "validada": false,
      "duracion": 3.4,
      "cuadros": [
        {
          "t": 0,
          "pose": {}
        },
        {
          "t": 0.9,
          "pose": {
            "der": {
              "hombro": 70,
              "codo": 100,
              "dedos": [
                0,
                0,
                0,
                0,
                0
              ]
            },
            "boca": 0.3
          }
        },
        {
          "t": 1.8,
          "pose": {
            "der": {
              "hombro": 70,
              "codo": 100,
              "dedos": [
                1,
                1,
                1,
                1,
                1
              ]
            }
          }
        },
        {
          "t": 2.6,
          "pose": {
            "der": {
              "hombro": 70,
              "codo": 100,
              "dedos": [
                0,
                0,
                0,
                0,
                0
              ]
            }
          }
        },
        {
          "t": 3.4,
          "pose": {}
        }
      ]
    }
  ]
};
