import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

/** THP01: kontrak uji pipa FHE. `npx hardhat deploy --tags PipaFHE` */
const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const deployed = await hre.deployments.deploy("PipaFHE", { from: deployer, log: true });
  console.log(`PipaFHE contract: `, deployed.address);
};
export default func;
func.id = "deploy_pipaFHE";
func.tags = ["PipaFHE"];
