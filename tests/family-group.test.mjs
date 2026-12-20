import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FamilyGroup } from '../src/scene/FamilyGroup.js';
import { THEMES } from '../src/config/themes.js';

function findByName(object, name) {
  let match = null;
  object.traverse((child) => {
    if (!match && child.name === name) match = child;
  });
  return match;
}

test('family group builds the requested four people and their signature details', () => {
  const family = new FamilyGroup(THEMES.classicEmerald);

  assert.deepEqual(family.group.userData.characterNames, ['dad', 'mom', 'brother', 'sister']);
  assert.ok(findByName(family.characters.dad.root, 'GlassesFrame'));
  assert.ok(findByName(family.characters.dad.root, 'Shirt'));
  assert.ok(findByName(family.characters.mom.root, 'WavyHairCurl'));
  assert.ok(findByName(family.characters.mom.root, 'DressSkirt'));
  assert.ok(findByName(family.characters.brother.root, 'BasketballJersey'));
  assert.ok(findByName(family.characters.brother.root, 'JerseyNumber'));
  assert.ok(findByName(family.characters.brother.root, 'StraightBangs'));
  assert.ok(findByName(family.characters.sister.root, 'PrincessSkirtBottom'));
  assert.ok(findByName(family.characters.sister.root, 'LongSideHair'));
  assert.ok(findByName(family.characters.sister.root, 'StraightBangs'));
  const sisterSkirt = findByName(family.characters.sister.root, 'PrincessSkirtBottom');
  assert.ok(sisterSkirt.geometry.parameters.radiusBottom <= 0.6);
  assert.ok(sisterSkirt.geometry.parameters.radiusTop <= 0.42);

  family.dispose();
});

test('family group follows the camera-right anchor and scales for portrait screens', () => {
  const family = new FamilyGroup(THEMES.classicEmerald);
  const camera = new THREE.PerspectiveCamera(47, 1.6, 0.1, 180);
  camera.position.set(0, 8, -23);
  camera.lookAt(0, 4.25, 0);

  family.update(1, 0.016, camera, 1);
  camera.updateMatrixWorld();
  const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).normalize();
  const desktopProjection = family.group.position.dot(right);
  assert.ok(desktopProjection > 5);
  assert.ok(Math.abs(family.group.scale.x - 1.28) < 0.001);

  camera.aspect = 390 / 844;
  camera.updateProjectionMatrix();
  family.update(2, 0.016, camera, 1);
  camera.updateMatrixWorld();
  const mobileRight = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).normalize();
  const mobileProjection = family.group.position.dot(mobileRight);
  assert.ok(mobileProjection > 2 && mobileProjection < 3);
  assert.ok(Math.abs(family.group.scale.x - 0.8) < 0.001);

  family.setVisible(false);
  assert.equal(family.group.visible, false);
  family.dispose();
});

test('family group supports independent rotation and zoom without changing the scene camera', () => {
  const family = new FamilyGroup(THEMES.classicEmerald);
  const camera = new THREE.PerspectiveCamera(47, 1.6, 0.1, 180);
  camera.position.set(0, 8, -23);
  camera.lookAt(0, 4.25, 0);

  family.rotateBy(0.65);
  family.zoomBy(1.35);
  family.update(1, 0.016, camera, 1);

  assert.ok(Math.abs(family.charactersGroup.rotation.y - 0.65) < 0.001);
  assert.ok(Math.abs(family.group.scale.x - 1.28 * 1.35) < 0.001);
  assert.ok(Math.abs(camera.position.x) < 0.001);
  assert.ok(Math.abs(camera.position.z + 23) < 0.001);

  family.zoomBy(100);
  assert.equal(family.userZoom, 1.5);
  family.zoomBy(0.001);
  assert.equal(family.userZoom, 0.55);

  family.resetUserTransform();
  assert.equal(family.userYaw, 0);
  assert.equal(family.userZoom, 1);
  family.dispose();
});
